import { AiNotConfiguredError } from "@/lib/ai";
import { ExtractionIncompleteError, extractBill } from "@/lib/bills/extract";
import { insertBill } from "@/lib/bills/repo";

export const maxDuration = 60;

/** 6 MB of base64 ≈ 4.5 MB of image — comfortably above a compressed phone photo. */
const MAX_BASE64 = 6_000_000;

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp", "image/heic"]);

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Expected JSON body." }, { status: 400 });
  }

  const image = (body as { image?: unknown })?.image;
  if (typeof image !== "string") {
    return Response.json({ error: "Expected { image: dataUrl }." }, { status: 400 });
  }

  const match = /^data:([^;]+);base64,(.*)$/s.exec(image);
  if (!match) {
    return Response.json({ error: "Image must be a base64 data URL." }, { status: 400 });
  }

  const [, mime, base64] = match;
  if (!ALLOWED_MIME.has(mime)) {
    return Response.json({ error: `Unsupported image type: ${mime}` }, { status: 400 });
  }
  if (base64.length > MAX_BASE64) {
    return Response.json({ error: "Image is too large. Retake at a lower quality." }, { status: 413 });
  }

  try {
    const bytes = Buffer.from(base64, "base64");
    const { extraction, rawText } = await extractBill(bytes, mime);
    const id = await insertBill(extraction, { base64, mime }, rawText);

    return Response.json({ id, extraction }, { status: 201 });
  } catch (error) {
    if (error instanceof AiNotConfiguredError) {
      return Response.json({ error: error.message }, { status: 503 });
    }
    if (error instanceof ExtractionIncompleteError) {
      return Response.json({ error: error.message }, { status: 422 });
    }

    console.error("bill extraction failed", error);
    return Response.json(
      { error: "Could not read this document. Try a clearer photo." },
      { status: 500 },
    );
  }
}
