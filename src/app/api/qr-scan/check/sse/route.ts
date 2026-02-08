import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const INTERVAL_MS = 2000;

/**
 * SSE for QR scan status. Replaces polling on generate-ticket pages.
 * Query: token (required).
 */
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  if (!token) {
    return new Response("Missing token", { status: 400 });
  }

  const encoder = new TextEncoder();
  let intervalId: ReturnType<typeof setInterval> | null = null;

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        try {
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
          );
        } catch (_) {}
      };

      const push = async () => {
        try {
          const qrScan = await prisma.qrScan.findUnique({
            where: { token },
            select: { scanned: true, scanned_at: true },
          });
          if (!qrScan) {
            send("status", { scanned: false, message: "QR scan record not found" });
            return;
          }
          send("status", {
            scanned: qrScan.scanned,
            scanned_at: qrScan.scanned_at,
          });
        } catch (err) {
          console.error("[qr-scan/check/sse] Error:", err);
          send("error", { error: String(err) });
        }
      };

      await push();
      intervalId = setInterval(push, INTERVAL_MS);
    },
    cancel() {
      if (intervalId) clearInterval(intervalId);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-store, no-cache, must-revalidate",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
