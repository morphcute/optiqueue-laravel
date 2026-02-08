import { NextRequest } from "next/server";
import { getCurrentQueueUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const INTERVAL_MS = 30000;

/**
 * SSE for chat unread count (staff). Replaces sidebar polling.
 */
export async function GET(request: NextRequest) {
  const user = await getCurrentQueueUser();
  if (!user) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
    });
  }

  const role = user.Role.toUpperCase();
  if (role !== "STAFF" && role !== "ADMINISTRATOR") {
    return new Response(JSON.stringify({ error: "Forbidden" }), {
      status: 403,
    });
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
          let serviceIds: number[] = [];
          if (user.AssignedCounterID) {
            const c = await prisma.counter.findUnique({
              where: { CountersID: user.AssignedCounterID },
              select: {
                AssignedService: true,
                AssignedService1: true,
                AssignedService2: true,
                AssignedService3: true,
                AssignedService4: true,
              },
            });
            if (c) {
              serviceIds = [
                c.AssignedService,
                c.AssignedService1,
                c.AssignedService2,
                c.AssignedService3,
                c.AssignedService4,
              ].filter((id): id is number => typeof id === "number" && id > 0);
            }
          }
          const conversations = await prisma.chatConversation.findMany({
            where:
              serviceIds.length > 0 ? { serviceId: { in: serviceIds } } : undefined,
            include: {
              _count: {
                select: {
                  messages: {
                    where: { isRead: false, senderType: "student" },
                  },
                },
              },
            },
          });
          const total = conversations.reduce(
            (sum, c) => sum + (c._count?.messages ?? 0),
            0
          );
          send("unread", { unread: total });
        } catch (err) {
          console.error("[chat/unread/sse] Error:", err);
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
