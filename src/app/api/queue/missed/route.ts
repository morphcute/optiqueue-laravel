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

      // 3. Increment user's no-show count and check for suspension
      if (queue.user_id) {
        const user = await tx.user.findUnique({
          where: { UserID: queue.user_id },
          select: { total_no_shows: true },
        });

        if (user) {
          const newNoShowCount = user.total_no_shows + 1;
          let suspensionDays = 0;

          // Progressive suspension thresholds
          if (newNoShowCount === 3) {
            suspensionDays = 1; // 1 day for 3rd no-show
          } else if (newNoShowCount === 6) {
            suspensionDays = 3; // 3 days for 6th no-show
          } else if (newNoShowCount >= 10) {
            suspensionDays = 7; // 7 days for 10th+ no-show
          }

          let suspensionData = {};

          if (suspensionDays > 0) {
            const suspensionEnd = new Date();
            suspensionEnd.setDate(suspensionEnd.getDate() + suspensionDays);

            suspensionData = {
              is_suspended: true,
              suspended_until: suspensionEnd,
              suspension_reason: `Automatically suspended for ${suspensionDays} days due to reaching ${newNoShowCount} no-shows.`,
            };
          }

          await tx.user.update({
            where: { UserID: queue.user_id },
            data: {
              total_no_shows: { increment: 1 },
              ...suspensionData,
            },
          });
        }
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