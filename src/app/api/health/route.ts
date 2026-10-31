import { configured } from "@/lib/env";

/**
 * Deploy smoke test. Point uptime checks (and your own sanity) at /api/health.
 * Reports only booleans — never echo a secret back to the browser.
 */
export async function GET() {
  return Response.json({
    ok: true,
    service: "hackathon-starter",
    configured,
    timestamp: new Date().toISOString(),
  });
}
