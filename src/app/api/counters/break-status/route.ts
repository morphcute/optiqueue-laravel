// app/api/counters/break-status/route.ts
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const now = new Date();

    // Fetch all counters currently on break
    const counters = await prisma.counter.findMany({
      where: { isOnBreak: true },
      select: {
        CountersID: true,
        Name: true,
        breakStartTime: true,
        breakEndTime: true,
        breakReason: true,
      },
    });

    // Find expired breaks
    const expired = counters.filter(
      (c) => c.breakEndTime && c.breakEndTime < now
    );

    // Auto-clear expired breaks
    if (expired.length > 0) {
      await prisma.counter.updateMany({
        where: {
          CountersID: { in: expired.map((c) => c.CountersID) },
        },
        data: {
          isOnBreak: false,
          breakStartTime: null,
          breakEndTime: null,
          breakReason: null,
        },
      });
    }

    // Return only active breaks
    const activeBreaks = counters.filter(
      (c) => !c.breakEndTime || c.breakEndTime >= now
    );

    return NextResponse.json({
      status: "success",
      data: activeBreaks,
    });
  } catch (error) {
    console.error("BREAK STATUS ERROR:", error);
    return NextResponse.json(
      { status: "error", message: "Failed to fetch break status" },
      { status: 500 }
    );
  }
}