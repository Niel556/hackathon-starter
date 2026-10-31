import { z } from "zod";

import { AiNotConfiguredError, streamChat } from "@/lib/ai";

const Body = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["system", "user", "assistant"]),
        content: z.string().min(1).max(8000),
      }),
    )
    .min(1)
    .max(50),
});

export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return Response.json({ error: "Expected { messages: [...] }" }, { status: 400 });
  }

  try {
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of streamChat(parsed.data.messages)) {
            controller.enqueue(encoder.encode(chunk));
          }
        } catch (error) {
          console.error("AI stream failed", error);
          controller.enqueue(encoder.encode("\n\n[generation failed — check server logs]"));
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "cache-control": "no-store",
      },
    });
  } catch (error) {
    if (error instanceof AiNotConfiguredError) {
      return Response.json({ error: error.message }, { status: 503 });
    }
    throw error;
  }
}
