
// src/app/api/queue/missed/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma"; // ✅ USE SHARED INSTANCE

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

    // Mark as missed
    await prisma.queue.update({
      where: { QueueID: queueid },
      data: { 
        Missed: 1,
        was_no_show: true,
      },
    });

    return NextResponse.json({
      status: "success",
      message: "Ticket marked as missed",
    });
  } catch (error) {
    console.error("Error marking as missed:", error);
    return NextResponse.json(
      { status: "error", message: "Failed to mark as missed" },
      { status: 500 }
    );
  }
}