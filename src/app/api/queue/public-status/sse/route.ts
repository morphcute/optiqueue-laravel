import { getPublicStatus } from "@/lib/public-queue-status";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const INTERVAL_MS = 3000;

/**
 * Server-Sent Events stream for public queue status.
 * Replaces polling of /api/queue/public-status.
 * Event: "status" with full departments data.
 */
export async function GET() {
  const encoder = new TextEncoder();
  let intervalId: ReturnType<typeof setInterval> | null = null;

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        try {
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
          );
        } catch (_) {
          // client disconnected
        }
      };

      const push = async () => {
        try {
          const data = await getPublicStatus();
          send("status", data);
        } catch (err) {
          console.error("[public-status-sse] Error:", err);
          send("error", { status: "error", message: String(err) });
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
