import { AiNotConfiguredError } from "@/lib/ai";
import { ExtractionIncompleteError, extractBill } from "@/lib/bills/extract";

/**
 * Dev-only: run extraction without touching the database. Used to tune the
 * prompt against real bills before anything is stored.
 *
 *   npm run dev
 *   node scripts/try-extract.mjs samples/lesco-oct-2026.png
 */
export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production") {
    return new Response("Not found", { status: 404 });
  }

  const body = (await request.json().catch(() => null)) as { image?: string } | null;
  const match = /^data:([^;]+);base64,(.*)$/s.exec(body?.image ?? "");

  if (!match) {
    return Response.json({ error: "Expected { image: dataUrl }" }, { status: 400 });
  }

  const [, mime, base64] = match;

  try {
    const started = Date.now();
    const result = await extractBill(Buffer.from(base64, "base64"), mime);
    return Response.json({
      ms: Date.now() - started,
      attempts: result.attempts,
      extraction: result.extraction,
      rawText: result.rawText,
    });
  } catch (error) {
    if (error instanceof AiNotConfiguredError) {
      return Response.json({ error: error.message }, { status: 503 });
    }
    if (error instanceof ExtractionIncompleteError) {
      return Response.json(
        { error: error.message, rawText: error.rawText },
        { status: 422 },
      );
    }
    console.error("dev extract failed", error);
    return Response.json({ error: String(error) }, { status: 500 });
  }
}
