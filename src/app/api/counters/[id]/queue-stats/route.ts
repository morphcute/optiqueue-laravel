// app/api/queue-stats/[id]/route.ts  (example path)
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const counterid = Number.parseInt(id, 10);

    if (Number.isNaN(counterid)) {
      return NextResponse.json(
        { status: "error", message: "Invalid counter id" },
        { status: 400 }
      );
    }

    const counter = await prisma.counter.findUnique({
      where: { CountersID: counterid },
    });

    if (!counter) {
      return NextResponse.json(
        { status: "error", message: "Counter not found" },
        { status: 404 }
      );
    }

    const serviceIds = [
      counter.AssignedService,
      counter.AssignedService1,
      counter.AssignedService2,
      counter.AssignedService3,
      counter.AssignedService4,
    ].filter((sid) => sid > 0);

    if (serviceIds.length === 0) {
      return NextResponse.json({
        status: "success",
        totalQueue: 0,
        served: 0,
      });
    }

    // Run both counts in parallel (minor speedup)
    const [totalQueue, served] = await Promise.all([
      prisma.queue.count({
        where: {
          ServiceID: { in: serviceIds },
          Called: 0,
          Missed: 0,
        },
      }),
      prisma.queue.count({
        where: {
          ServiceID: { in: serviceIds },
          Called: 1,
          CreatedDateTime: {
            gte: new Date(new Date().setHours(0, 0, 0, 0)),
          },
        },
      }),
    ]);

    return NextResponse.json({
      status: "success",
      totalQueue,
      served,
    });
  } catch (error) {
    console.error("Error fetching queue stats:", error);
    return NextResponse.json(
      { status: "error", message: "Failed to fetch queue stats" },
      { status: 500 }
    );
  }
}
