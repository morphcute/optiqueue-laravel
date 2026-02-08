import { NextRequest } from "next/server";
import { getCurrentQueueUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const INTERVAL_MS = 5000;
const BASE = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL || "";

/**
 * SSE for student status (credits, suspension). Replaces polling in virtual-queue.
 * Auth required.
 */
export async function GET(request: NextRequest) {
  const user = await getCurrentQueueUser();
  if (!user) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
    });
  }

  if (!BASE) {
    return new Response("Missing base URL", { status: 500 });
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
          const res = await fetch(`${BASE}/api/student/status`, {
            cache: "no-store",
            headers: request.headers,
          });
          const data = await res.json();
          send("status", data);
        } catch (err) {
          console.error("[student/status/sse] Error:", err);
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
