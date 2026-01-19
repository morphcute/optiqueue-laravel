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

  const notified = {
    incoming: new Set<number>(),
    answered: new Set<number>(),
    ended: new Set<number>(),
  };

  writer.write(
    encoder.encode(`data: ${JSON.stringify({ type: "connected" })}\n\n`)
  );

  const interval = setInterval(async () => {
    const call = await prisma.callLog.findFirst({
      where: { conversationId },
      orderBy: { startedAt: "desc" },
      include: {
        caller: true,
      },
    });

    if (!call) return;

    if (
      call.status === "calling" &&
      !notified.incoming.has(call.id)
    ) {
      notified.incoming.add(call.id);
      writer.write(
        encoder.encode(`data: ${JSON.stringify({
          type: "incoming-call",
          conversationId,
          callLogId: call.id,
          callerId: call.callerId,
          callerName: call.caller.Name,
          callerType: call.callerType,
          roomName: call.roomName,
          startedAt: call.startedAt,
        })}\n\n`)
      );
    }

    if (
      call.status === "active" &&
      !notified.answered.has(call.id)
    ) {
      notified.answered.add(call.id);
      writer.write(
        encoder.encode(`data: ${JSON.stringify({
          type: "call-answered",
          roomName: call.roomName,
          callerId: call.callerId,
          callerName: call.caller.Name,
          callerType: call.callerType,
        })}\n\n`)
      );
    }

    if (
      ["ended", "declined"].includes(call.status) &&
      !notified.ended.has(call.id)
    ) {
      notified.ended.add(call.id);
      writer.write(
        encoder.encode(`data: ${JSON.stringify({
          type: "call-ended",
        })}\n\n`)
      );
    }
  }, 1500);

  req.signal.addEventListener("abort", () => {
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