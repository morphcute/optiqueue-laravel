import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const TICK_MS = 2000;
const BASE = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL || "";

/**
 * SSE for call window: break_status, assigned_services, queue_stats.
 * Replaces polling of break/status, assigned-services, queue-stats.
 * Query: serviceId (optional) for queue-stats.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const counterId = id;
  const serviceId = request.nextUrl.searchParams.get("serviceId") || "";

  if (!counterId || !BASE) {
    return new Response("Missing counter or base URL", { status: 400 });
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
          const [breakRes, servicesRes, statsRes] = await Promise.all([
            fetch(`${BASE}/api/counters/${counterId}/break/status`, {
              cache: "no-store",
              headers: request.headers,
            }),
            fetch(`${BASE}/api/counters/${counterId}/assigned-services`, {
              cache: "no-store",
              headers: request.headers,
            }),
            fetch(
              `${BASE}/api/counters/${counterId}/queue-stats${serviceId ? `?serviceId=${serviceId}` : ""}`,
              { cache: "no-store", headers: request.headers }
            ),
          ]);

          const breakData = await breakRes.json();
          const servicesData = await servicesRes.json();
          const statsData = await statsRes.json();

          if (breakData.status === "success")
            send("break_status", breakData);
          if (servicesData.status === "success")
            send("assigned_services", servicesData);
          if (statsData.status === "success")
            send("queue_stats", statsData);
        } catch (err) {
          console.error("[counters/sse] Error:", err);
          send("error", { status: "error", message: String(err) });
        }
      };

      await push();
      intervalId = setInterval(push, TICK_MS);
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
