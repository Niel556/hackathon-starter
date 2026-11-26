import { env } from "@/lib/env";

export type ContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

export type ChatMessage = {
  role: "system" | "user" | "assistant";
  /** Plain text, or an array of parts for multimodal input. */
  content: string | ContentPart[];
};

export type ChatOptions = {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  signal?: AbortSignal;
  /** Gemini: "minimal" | "low" | "medium" | "high". Ignored where unsupported. */
  reasoningEffort?: "minimal" | "low" | "medium" | "high";
};

export class AiNotConfiguredError extends Error {
  constructor() {
    super("OPENAI_API_KEY is not set. Add it to .env.local, then restart `npm run dev`.");
    this.name = "AiNotConfiguredError";
  }
}

export class AiRequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "AiRequestError";
  }
}

/** Provider-side conditions worth retrying on another model. */
const RETRYABLE = new Set([429, 500, 502, 503, 504]);

function endpoint(path: string): string {
  return `${env.aiBaseUrl.replace(/\/+$/, "")}${path}`;
}

/**
 * Primary model first, then the configured fallbacks. Providers 503 under load
 * routinely — during a live demo that must degrade, not fail.
 */
function modelChain(preferred?: string): string[] {
  return [...new Set([preferred ?? env.aiModel, ...env.aiFallbacks].filter(Boolean))];
}

function requestBody(
  messages: ChatMessage[],
  options: ChatOptions,
  model: string,
  stream: boolean,
) {
  return JSON.stringify({
    model,
    messages,
    temperature: options.temperature ?? 0.2,
    max_tokens: options.maxTokens ?? 1500,
    stream,
    ...(options.reasoningEffort ? { reasoning_effort: options.reasoningEffort } : {}),
  });
}

/** A hung provider connection must not hold a request open forever. */
const ATTEMPT_TIMEOUT_MS = 20_000;
const PASSES = 2;

function attemptSignal(signal?: AbortSignal): AbortSignal {
  const timeout = AbortSignal.timeout(ATTEMPT_TIMEOUT_MS);
  return signal ? AbortSignal.any([signal, timeout]) : timeout;
}

async function postChat(
  messages: ChatMessage[],
  options: ChatOptions,
  stream: boolean,
): Promise<Response> {
  if (!env.aiApiKey) throw new AiNotConfiguredError();

  const chain = modelChain(options.model);
  let lastError: unknown;

  // Two passes: overload is often momentary, so a second sweep a moment later
  // rescues a request that would otherwise fail the user's upload.
  for (let pass = 1; pass <= PASSES; pass += 1) {
    for (const model of chain) {
      try {
        const response = await fetch(endpoint("/chat/completions"), {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${env.aiApiKey}`,
          },
          signal: attemptSignal(options.signal),
          body: requestBody(messages, options, model, stream),
        });

        if (response.ok && response.body) return response;

        const detail = await response.text().catch(() => "");
        const error = new AiRequestError(
          response.status,
          `AI request failed (${response.status}) [${model}]: ${detail.slice(0, 300)}`,
        );

        // A bad key or unknown model will fail identically everywhere — stop.
        if (!RETRYABLE.has(response.status)) throw error;

        lastError = error;
        console.warn(`model ${model} unavailable (${response.status}), trying next`);
      } catch (cause) {
        if (cause instanceof AiRequestError && !RETRYABLE.has(cause.status)) throw cause;
        lastError = cause;
        console.warn(
          `model ${model} failed (${(cause as Error)?.name ?? "error"}), trying next`,
        );
      }
    }

    if (pass < PASSES) await new Promise((resolve) => setTimeout(resolve, 1200));
  }

  throw lastError instanceof Error ? lastError : new Error("No model available");
}

/** Build an image content part from raw bytes — the format every provider accepts. */
export function imagePart(bytes: Uint8Array, mime: string): ContentPart {
  return {
    type: "image_url",
    image_url: { url: `data:${mime};base64,${Buffer.from(bytes).toString("base64")}` },
  };
}

/**
 * Streams a completion token-by-token. Works with any OpenAI-compatible API
 * (Gemini, OpenAI, Groq, Together, OpenRouter, Ollama, vLLM) — point
 * OPENAI_BASE_URL at it.
 */
export async function* streamChat(
  messages: ChatMessage[],
  options: ChatOptions = {},
): AsyncGenerator<string> {
  const response = await postChat(messages, options, true);
  if (!response.body) throw new Error("AI response had no body");

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? ""; // keep the trailing partial line

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue; // comments / keep-alives

      const payload = trimmed.slice(5).trim();
      if (payload === "[DONE]") return;

      try {
        const parsed = JSON.parse(payload);
        const delta = parsed?.choices?.[0]?.delta?.content;
        if (typeof delta === "string" && delta.length > 0) yield delta;
      } catch {
        // A malformed frame should not kill the stream.
      }
    }
  }
}

/** Non-streaming helper for the common "give me one answer" case. */
export async function chat(messages: ChatMessage[], options: ChatOptions = {}): Promise<string> {
  const response = await postChat(messages, options, false);
  const payload = await response.json();
  const content = payload?.choices?.[0]?.message?.content;

  if (typeof content === "string") return content;

  // Some compatible providers return content as a parts array.
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part?.text === "string" ? part.text : ""))
      .join("");
  }

  throw new Error("AI response contained no text");
}

/**
 * Pull the first JSON object out of a response. Models wrap JSON in ``` fences
 * or add a sentence of preamble often enough that parsing the raw string is a
 * reliable way to lose a demo.
 */
export function extractJsonBlock(text: string): string | null {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(text);
  const candidate = fenced ? fenced[1] : text;

  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;

  return candidate.slice(start, end + 1);
}
