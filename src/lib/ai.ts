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
  /** Gemini: "low" | "medium" | "high". Ignored by providers that don't support it. */
  reasoningEffort?: "minimal" | "low" | "medium" | "high";
};

export class AiNotConfiguredError extends Error {
  constructor() {
    super("OPENAI_API_KEY is not set. Add it to .env.local, then restart `npm run dev`.");
    this.name = "AiNotConfiguredError";
  }
}

function endpoint(path: string): string {
  return `${env.aiBaseUrl.replace(/\/+$/, "")}${path}`;
}

function headers(): HeadersInit {
  return {
    "content-type": "application/json",
    authorization: `Bearer ${env.aiApiKey}`,
  };
}

function requestBody(messages: ChatMessage[], options: ChatOptions, stream: boolean) {
  return JSON.stringify({
    model: options.model ?? env.aiModel,
    messages,
    temperature: options.temperature ?? 0.2,
    max_tokens: options.maxTokens ?? 1500,
    stream,
    ...(options.reasoningEffort ? { reasoning_effort: options.reasoningEffort } : {}),
  });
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
 *
 *   for await (const chunk of streamChat([{ role: "user", content: "hi" }])) {
 *     process.stdout.write(chunk);
 *   }
 */
export async function* streamChat(
  messages: ChatMessage[],
  options: ChatOptions = {},
): AsyncGenerator<string> {
  if (!env.aiApiKey) throw new AiNotConfiguredError();

  const response = await fetch(endpoint("/chat/completions"), {
    method: "POST",
    headers: headers(),
    signal: options.signal,
    body: requestBody(messages, options, true),
  });

  if (!response.ok || !response.body) {
    const detail = await response.text().catch(() => "");
    throw new Error(`AI request failed (${response.status}): ${detail.slice(0, 300)}`);
  }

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
  if (!env.aiApiKey) throw new AiNotConfiguredError();

  const response = await fetch(endpoint("/chat/completions"), {
    method: "POST",
    headers: headers(),
    signal: options.signal,
    body: requestBody(messages, options, false),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`AI request failed (${response.status}): ${detail.slice(0, 300)}`);
  }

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
