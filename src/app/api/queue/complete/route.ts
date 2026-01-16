// ========================================
// 2. NEW: /api/queue/complete/route.ts
// ========================================
// Create this new endpoint for when staff finishes serving a customer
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

    // ✅ Update both queues AND student_tickets in a transaction
    await prisma.$transaction(async (tx) => {
      // Verify the queue exists and was called
      const queue = await tx.queue.findUnique({
        where: { QueueID: queueid },
        select: { Called: true, Missed: true },
      });

      if (!queue) {
        throw new Error("Queue not found");
      }

      if (queue.Called === 0) {
        throw new Error("Cannot complete a ticket that hasn't been called");
      }

      if (queue.Missed === 1) {
        throw new Error("Cannot complete a missed ticket");
      }

      // Update student ticket to completed
      await tx.studentTicket.updateMany({
        where: { queueId: queueid },
        data: {
          status: "completed",
          completedAt: new Date(),
        },
      });
    });

    return NextResponse.json({
      status: "success",
      message: "Ticket marked as completed",
    });
  } catch (error: any) {
    console.error("Error completing ticket:", error);
    return NextResponse.json(
      { 
        status: "error", 
        message: error.message || "Failed to complete ticket" 
      },
      { status: 500 }
    );
  }
}