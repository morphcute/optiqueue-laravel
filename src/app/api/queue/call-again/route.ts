import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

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
        { status: 400 },
      );
    }

    // 🔹 today window
    const now = new Date();
    const startOfDay = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    const endOfDay = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
    );

    // Fetch needed queue fields including prefix and transfer info
    const currentQueue = await prisma.queue.findUnique({
      where: { QueueID: queueIdNumber },
      select: {
        QueueID: true,
        TicketNumber: true,       // numeric string, e.g. "1001"
        PreferredPrefix: true,    // e.g. "ENR"
        Called: true,
        Missed: true,
        ServiceID: true,
        TransferredTicket: true,
        TransferredServiceID: true,
        CreatedDateTime: true,
      },
    });

    if (!currentQueue) {
      return NextResponse.json(
        { status: "error", message: "Queue ticket not found" },
        { status: 404 },
      );
    }

    // 🔹 block recalling tickets from previous days
    if (
      currentQueue.CreatedDateTime < startOfDay ||
      currentQueue.CreatedDateTime >= endOfDay
    ) {
      return NextResponse.json(
        { status: "error", message: "Ticket is not from today" },
        { status: 400 },
      );
    }

    if (currentQueue.Missed === 1) {
      return NextResponse.json(
        { status: "error", message: "Ticket has been marked as missed" },
        { status: 400 },
      );
    }

    if (currentQueue.Called === 0) {
      return NextResponse.json(
        { status: "error", message: "Ticket hasn't been called yet" },
        { status: 400 },
      );
    }

    const fullTicketNumber = `${currentQueue.PreferredPrefix ?? ""}${
      currentQueue.TicketNumber
    }`;

    // Effective service: transferred or original
    const effectiveServiceId =
      currentQueue.TransferredTicket === 1 &&
      currentQueue.TransferredServiceID !== null
        ? currentQueue.TransferredServiceID
        : currentQueue.ServiceID;

    // Create call and count in parallel
    const [, callCount] = await Promise.all([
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
        where: {
          QueueID: queueIdNumber,
          CalledDateTime: {
            gte: startOfDay,
            lt: endOfDay,
          },
        },
      }),
    ]);

    return NextResponse.json({
      status: "success",
      message: "Ticket recalled",
      TicketNumber: currentQueue.TicketNumber,    // numeric part
      Prefix: currentQueue.PreferredPrefix,       // prefix alone
      FullTicketNumber: fullTicketNumber,         // e.g. "ENR1001"
      EffectiveServiceID: effectiveServiceId,     // current owner service
      callCount,
    });
  } catch (error) {
    console.error("Error in call-again:", error);
    return NextResponse.json(
      { status: "error", message: "Failed to recall ticket" },
      { status: 500 },
    );
  }
}
