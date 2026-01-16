// ========================================
// 1. FIXED: /api/queue/missed/route.ts
// ========================================
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { queueid } = body;

    if (!queueid) {
      return NextResponse.json(
        { status: "error", message: "Missing queue ID" },
        { status: 400 }
      );
    }

    // ✅ FIX: Update both queues AND student_tickets in a transaction
    await prisma.$transaction(async (tx) => {
      // 1. Mark queue as missed
      const queue = await tx.queue.update({
        where: { QueueID: queueid },
        data: { 
          Missed: 1,
          was_no_show: true,
        },
        select: { user_id: true },
      });

      // 2. Update corresponding student ticket
      await tx.studentTicket.updateMany({
        where: { queueId: queueid },
        data: {
          status: "no_show",
          completedAt: new Date(),
        },
      });

      // 3. Increment user's no-show count if user exists
      if (queue.user_id) {
        await tx.user.update({
          where: { UserID: queue.user_id },
          data: {
            total_no_shows: { increment: 1 },
          },
        });
      }
    });

    return NextResponse.json({
      status: "success",
      message: "Ticket marked as missed and no-show recorded",
    });
  } catch (error) {
    console.error("Error marking as missed:", error);
    return NextResponse.json(
      { status: "error", message: "Failed to mark as missed" },
      { status: 500 }
    );
  }
}