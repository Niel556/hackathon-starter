import { getBillImage } from "@/lib/bills/repo";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const numericId = Number(id);

  if (!Number.isInteger(numericId) || numericId <= 0) {
    return new Response("Not found", { status: 404 });
  }

  const image = await getBillImage(numericId);
  if (!image) return new Response("Not found", { status: 404 });

  const bytes = Buffer.from(image.data, "base64");

  return new Response(new Uint8Array(bytes), {
    headers: {
      "content-type": image.mime,
      "cache-control": "private, max-age=3600",
      "content-length": String(bytes.byteLength),
    },
  });
}
