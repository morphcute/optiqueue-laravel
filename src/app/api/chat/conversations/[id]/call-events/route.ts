// src/app/api/chat/conversations/[id]/call-events/route.ts
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: any) {
  const { id } = await params;
  const conversationId = Number(id);

  const session = await auth();
  if (!session?.user?.id) {
    return new Response("Unauthorized", { status: 401 });
  }

  const encoder = new TextEncoder();
  const stream = new TransformStream();
  const writer = stream.writable.getWriter();

  // Track the current active call ID to avoid processing old calls
  let currentCallId: number | null = null;
  
  const notified = {
    incoming: new Set<number>(),
    answered: new Set<number>(),
    ended: new Set<number>(),
  };

  writer.write(
    encoder.encode(`data: ${JSON.stringify({ type: "connected" })}\n\n`)
  );

  const interval = setInterval(async () => {
    try {
      // Get the most recent call that is NOT ended/declined
      const activeCall = await prisma.callLog.findFirst({
        where: { 
          conversationId,
          status: { in: ["calling", "active"] }
        },
        orderBy: { startedAt: "desc" },
        include: {
          caller: true,
        },
      });

      // If there's an active call, process it
      if (activeCall) {
        // Update current call ID
        if (currentCallId !== activeCall.id) {
          currentCallId = activeCall.id;
          // Clear previous notifications when new call starts
          notified.incoming.clear();
          notified.answered.clear();
          notified.ended.clear();
        }

        // Handle "calling" status
        if (
          activeCall.status === "calling" &&
          !notified.incoming.has(activeCall.id)
        ) {
          notified.incoming.add(activeCall.id);
          console.log(`[SSE] Sending incoming-call event for call ${activeCall.id}`);
          writer.write(
            encoder.encode(`data: ${JSON.stringify({
              type: "incoming-call",
              conversationId,
              callLogId: activeCall.id,
              callerId: activeCall.callerId,
              callerName: activeCall.caller.Name,
              callerType: activeCall.callerType,
              roomName: activeCall.roomName,
              startedAt: activeCall.startedAt,
            })}\n\n`)
          );
        }

        // Handle "active" status
        if (
          activeCall.status === "active" &&
          !notified.answered.has(activeCall.id)
        ) {
          notified.answered.add(activeCall.id);
          console.log(`[SSE] Sending call-answered event for call ${activeCall.id}`);
          writer.write(
            encoder.encode(`data: ${JSON.stringify({
              type: "call-answered",
              roomName: activeCall.roomName,
              callerId: activeCall.callerId,
              callerName: activeCall.caller.Name,
              callerType: activeCall.callerType,
            })}\n\n`)
          );
        }
      } else if (currentCallId !== null) {
        // There was an active call, but now there isn't - it must have ended
        // Check if the last known call has ended
        const lastCall = await prisma.callLog.findUnique({
          where: { id: currentCallId },
        });

        if (lastCall && ["ended", "declined"].includes(lastCall.status) && !notified.ended.has(lastCall.id)) {
          notified.ended.add(lastCall.id);
          console.log(`[SSE] Sending call-ended event for call ${lastCall.id}`);
          writer.write(
            encoder.encode(`data: ${JSON.stringify({
              type: "call-ended",
            })}\n\n`)
          );
          // Reset current call ID
          currentCallId = null;
        }
      }
    } catch (error) {
      console.error("[SSE] Error in call-events interval:", error);
    }
  }, 1500);

  req.signal.addEventListener("abort", () => {
    console.log(`[SSE] Client disconnected from conversation ${conversationId}`);
    clearInterval(interval);
    writer.close();
  });

  return new Response(stream.readable, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}