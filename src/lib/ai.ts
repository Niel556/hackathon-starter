import { env } from "@/lib/env";

export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export type ChatOptions = {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  signal?: AbortSignal;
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

/**
 * Streams a completion token-by-token. Works with any OpenAI-compatible API
 * (OpenAI, Groq, Together, OpenRouter, Ollama, vLLM) — just point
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
    body: JSON.stringify({
      model: options.model ?? env.aiModel,
      messages,
      temperature: options.temperature ?? 0.7,
      max_tokens: options.maxTokens ?? 800,
      stream: true,
    }),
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
  let text = "";
  for await (const chunk of streamChat(messages, options)) text += chunk;
  return text;
}
