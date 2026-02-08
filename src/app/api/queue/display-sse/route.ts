import { getDisplayCalls, getDepartmentTickets } from "@/lib/queue-display";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const BASE = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL || "";

/**
 * Server-Sent Events stream for queue display.
 * Replaces polling: display-calls, department-tickets, videos, news.
 * Events: "calls", "department_tickets", "videos", "news".
 */
export async function GET() {
  const encoder = new TextEncoder();
  let lastCallsSince = new Date();
  let callsTick = 0;
  let deptTick = 0;
  let videosTick = 0;
  let newsTick = 0;
  const CALLS_INTERVAL_MS = 2000;
  const DEPT_INTERVAL_MS = 1000;
  const VIDEOS_INTERVAL_MS = 5000;
  const NEWS_INTERVAL_MS = 10000;
  const TICK_MS = 500;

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

      // Send initial department_tickets so client has data immediately
      try {
        const tickets = await getDepartmentTickets();
        send("department_tickets", { status: "success", tickets });
      } catch (err) {
        console.error("[display-sse] Initial dept fetch:", err);
      }

      if (BASE) {
        try {
          const [vRes, nRes] = await Promise.all([
            fetch(`${BASE}/api/videos`, { cache: "no-store" }),
            fetch(`${BASE}/api/display/news-flash`, { cache: "no-store" }),
          ]);
          const vData = await vRes.json();
          const nData = await nRes.json();
          if (vData.videos) send("videos", vData);
          if (nData.items !== undefined) send("news", nData);
        } catch (err) {
          console.error("[display-sse] Initial videos/news:", err);
        }
      }

      intervalId = setInterval(async () => {
        try {
          callsTick += TICK_MS;
          deptTick += TICK_MS;
          videosTick += TICK_MS;
          newsTick += TICK_MS;

          if (deptTick >= DEPT_INTERVAL_MS) {
            deptTick = 0;
            const tickets = await getDepartmentTickets();
            send("department_tickets", { status: "success", tickets });
          }

          if (callsTick >= CALLS_INTERVAL_MS) {
            callsTick = 0;
            const calls = await getDisplayCalls(lastCallsSince);
            if (calls.length > 0) {
              send("calls", { status: "success", calls });
              lastCallsSince = new Date();
            }
          }

          if (BASE && videosTick >= VIDEOS_INTERVAL_MS) {
            videosTick = 0;
            const vRes = await fetch(`${BASE}/api/videos`, { cache: "no-store" });
            const vData = await vRes.json();
            if (vData.videos) send("videos", vData);
          }

          if (BASE && newsTick >= NEWS_INTERVAL_MS) {
            newsTick = 0;
            const nRes = await fetch(`${BASE}/api/display/news-flash`, {
              cache: "no-store",
            });
            const nData = await nRes.json();
            if (nData.items !== undefined) send("news", nData);
          }
        } catch (err) {
          console.error("[display-sse] Error:", err);
          send("error", { status: "error", message: String(err) });
        }
      }, TICK_MS);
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
