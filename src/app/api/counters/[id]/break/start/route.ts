// app/api/counters/[id]/break/start/route.ts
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

    const body = await req.json().catch(() => null);

    if (!body || typeof body.breakDuration !== "number") {
      return NextResponse.json(
        { status: "error", message: "breakDuration is required (number)" },
        { status: 400 }
      );
    }

    const { breakDuration, reason } = body;

    if (breakDuration <= 0) {
      return NextResponse.json(
        { status: "error", message: "Invalid break duration" },
        { status: 400 }
      );
    }

    const now = new Date();
    const breakEndTime = new Date(now.getTime() + breakDuration * 60_000);

    const counter = await prisma.counter.update({
      where: { CountersID: counterId },
      data: {
        isOnBreak: true,
        breakStartTime: now,
        breakEndTime,
        breakReason: reason?.trim() || "Break",
      },
    });

    return NextResponse.json({
      status: "success",
      message: "Break started",
      data: {
        counterId: counter.CountersID,
        counterName: counter.Name,
        breakStartTime: counter.breakStartTime,
        breakEndTime: counter.breakEndTime,
        breakReason: counter.breakReason,
      },
    });
  } catch (error) {
    console.error("START BREAK ERROR:", error);
    return NextResponse.json(
      { status: "error", message: "Failed to start break" },
      { status: 500 }
    );
  }
}