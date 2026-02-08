import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const INTERVAL_MS = 4000;
const BASE = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL || "";

/**
 * SSE for public ticket status (by token). Replaces polling on ticket page and client-page.
 * Query: token (required).
 */
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  if (!token || !BASE) {
    return new Response("Missing token or base URL", { status: 400 });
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
          const res = await fetch(
            `${BASE}/api/queue/ticket-status?token=${encodeURIComponent(token)}`,
            { cache: "no-store" }
          );
          const data = await res.json();
          send("ticket", data);
        } catch (err) {
          console.error("[ticket-status/sse] Error:", err);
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
