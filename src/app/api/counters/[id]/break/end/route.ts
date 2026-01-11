// app/api/counters/[id]/break/end/route.ts
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function POST(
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

    const counter = await prisma.counter.update({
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
      message: "Break ended",
      data: {
        counterId: counter.CountersID,
        counterName: counter.Name,
      },
    });
  } catch (error) {
    console.error("END BREAK ERROR:", error);
    return NextResponse.json(
      { status: "error", message: "Failed to end break" },
      { status: 500 }
    );
  }
}