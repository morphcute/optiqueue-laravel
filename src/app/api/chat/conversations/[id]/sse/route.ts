import { NextRequest } from "next/server";
import { getCurrentQueueUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const INTERVAL_MS = 5000;
const BASE = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL || "";

/**
 * SSE for chat messages in a conversation. Fallback when Pusher is not configured.
 * Auth required. Pushes same shape as GET /api/chat/conversations/[id] (includes messages).
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentQueueUser();
  if (!user) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
    });
  }

  const { id } = await params;
  const conversationId = id;
  if (!conversationId || !BASE) {
    return new Response("Missing conversation id or base URL", { status: 400 });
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
            `${BASE}/api/chat/conversations/${conversationId}`,
            { cache: "no-store", headers: request.headers }
          );
          const data = await res.json();
          if (data?.messages) send("messages", data);
        } catch (err) {
          console.error("[chat/conversations/[id]/sse] Error:", err);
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
