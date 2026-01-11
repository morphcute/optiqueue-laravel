// app/api/counters/[id]/break/status/route.ts
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params;
    const counterId = Number(params.id);

    if (!counterId || Number.isNaN(counterId)) {
      return NextResponse.json(
        { status: "error", message: "Invalid counter ID" },
        { status: 400 }
      );
    }

    const counter = await prisma.counter.findUnique({
      where: { CountersID: counterId },
      select: {
        CountersID: true,
        Name: true,
        isOnBreak: true,
        breakStartTime: true,
        breakEndTime: true,
        breakReason: true,
      },
    });

    if (!counter) {
      return NextResponse.json(
        { status: "error", message: "Counter not found" },
        { status: 404 }
      );
    }

    const now = new Date();

    // Auto-clear expired break
    if (counter.isOnBreak && counter.breakEndTime && counter.breakEndTime < now) {
      await prisma.counter.update({
        where: { CountersID: counterId },
        data: {
          isOnBreak: false,
          breakStartTime: null,
          breakEndTime: null,
          breakReason: null,
        },
      });

      return NextResponse.json({
        status: "success",
        isOnBreak: false,
        breakEndTime: null,
        breakReason: null,
      });
    }

    return NextResponse.json({
      status: "success",
      isOnBreak: counter.isOnBreak || false,
      breakStartTime: counter.breakStartTime,
      breakEndTime: counter.breakEndTime,
      breakReason: counter.breakReason,
    });
  } catch (error) {
    console.error("BREAK STATUS ERROR:", error);
    return NextResponse.json(
      { status: "error", message: "Failed to fetch break status" },
      { status: 500 }
    );
  }
}