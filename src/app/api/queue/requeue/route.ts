import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getManilaDayBounds } from "@/utils/time";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { queueId } = body;

    if (!queueId) {
      return NextResponse.json(
        { status: "error", message: "Missing QueueID" },
        { status: 400 }
      );
    }

    const qId = parseInt(queueId, 10);
    const { startOfDay, endOfDay } = getManilaDayBounds();

    await prisma.$transaction(async (tx) => {
      // 1. Get the current ticket details to know its ServiceID
      const currentTicket = await tx.queue.findUnique({
        where: { QueueID: qId },
        select: { ServiceID: true }
      });

      if (!currentTicket) throw new Error("Ticket not found");

      // 2. Find the LATEST ticket in the queue for this service (excluding the current one)
      //    We want to find the "last person in line" to calculate the new time.
      const lastTicket = await tx.queue.findFirst({
        where: {
          ServiceID: currentTicket.ServiceID,
          CreatedDateTime: {
            gte: startOfDay,
            lt: endOfDay,
          },
          Called: 0,
          Missed: 0,
          QueueID: { not: qId } // Exclude itself
        },
        orderBy: {
          CreatedDateTime: 'desc'
        }
      });

      // 3. Calculate new timestamp
      //    If there's a last ticket, new time = lastTicket.CreatedDateTime + 5 mins
      //    If queue is empty, new time = Now + 5 mins
      let baseTime = lastTicket ? new Date(lastTicket.CreatedDateTime) : new Date();
      
      // Ensure we don't accidentally schedule it in the past if the last ticket was long ago
      // (Though 'waiting' tickets should generally be recent)
      if (baseTime < new Date()) {
        baseTime = new Date();
      }

      const fiveMinutes = 5 * 60 * 1000;
      const newCreatedTime = new Date(baseTime.getTime() + fiveMinutes);

      // 4. Update the ticket
      await tx.queue.update({
        where: { QueueID: qId },
        data: {
          Called: 0,
          Missed: 0,
          CreatedDateTime: newCreatedTime, // Move to back of line + 5 mins
        },
      });

      // 5. Update StudentTicket status
      await tx.studentTicket.updateMany({
        where: { queueId: qId },
        data: {
          status: "waiting",
        },
      });
    });

    return NextResponse.json({
      status: "success",
      message: "Ticket re-queued (+5 mins from last)",
    });
  } catch (error: any) {
    console.error("Error re-queuing ticket:", error);
    return NextResponse.json(
      { status: "error", message: "Failed to re-queue ticket" },
      { status: 500 }
    );
  }
}
