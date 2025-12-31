// FILE 2: /api/queue/call-again/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma"; // ✅ Import shared instance


export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { usersID, queueid, counterid } = body;

    const queueIdNumber = parseInt(queueid, 10);
    const counterIdNumber = parseInt(counterid, 10);
    const userIdNumber = parseInt(usersID, 10);

    if (
      isNaN(queueIdNumber) ||
      isNaN(counterIdNumber) ||
      isNaN(userIdNumber)
    ) {
      return NextResponse.json(
        { status: "error", message: "Invalid ID parameters" },
        { status: 400 }
      );
    }

    // 🔥 OPTIMIZATION 1: Use select() to fetch only needed fields
    const currentQueue = await prisma.queue.findUnique({
      where: { QueueID: queueIdNumber },
      select: {
        QueueID: true,
        TicketNumber: true,
        Called: true,
        Missed: true,
      },
    });

    if (!currentQueue) {
      return NextResponse.json(
        { status: "error", message: "Queue ticket not found" },
        { status: 404 }
      );
    }

    if (currentQueue.Missed === 1) {
      return NextResponse.json(
        { status: "error", message: "Ticket has been marked as missed" },
        { status: 400 }
      );
    }

    if (currentQueue.Called === 0) {
      return NextResponse.json(
        { status: "error", message: "Ticket hasn't been called yet" },
        { status: 400 }
      );
    }

    // 🔥 OPTIMIZATION 2: Create call and count in parallel
    const [call, callCount] = await Promise.all([
      prisma.call.create({
        data: {
          QueueID: queueIdNumber,
          CountersID: counterIdNumber,
          UsersID: userIdNumber,
          CalledDateTime: new Date(),
        },
        select: { CallID: true },
      }),
      prisma.call.count({
        where: { QueueID: queueIdNumber },
      }),
    ]);

    return NextResponse.json({
      status: "success",
      message: "Ticket recalled",
      TicketNumber: currentQueue.TicketNumber,
      callCount: callCount,
    });
  } catch (error) {
    console.error("Error in call-again:", error);
    return NextResponse.json(
      { status: "error", message: "Failed to recall ticket" },
      { status: 500 }
    );
  }
}