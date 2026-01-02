// app/api/queue-stats/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const counterid = Number.parseInt(id, 10);

    if (Number.isNaN(counterid)) {
      return NextResponse.json(
        { status: "error", message: "Invalid counter id" },
        { status: 400 },
      );
    }

    const counter = await prisma.counter.findUnique({
      where: { CountersID: counterid },
    });

    if (!counter) {
      return NextResponse.json(
        { status: "error", message: "Counter not found" },
        { status: 404 },
      );
    }

    const serviceIds = [
      counter.AssignedService,
      counter.AssignedService1,
      counter.AssignedService2,
      counter.AssignedService3,
      counter.AssignedService4,
    ].filter((sid) => typeof sid === "number" && sid > 0);

    if (serviceIds.length === 0) {
      return NextResponse.json({
        status: "success",
        totalQueue: 0,
        served: 0,
      });
    }

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    // Group by service fields to respect transferred tickets
    const [queueGroups, servedGroups] = await Promise.all([
      prisma.queue.groupBy({
        by: ["ServiceID", "TransferredServiceID", "TransferredTicket"],
        _count: true,
        where: {
          Called: 0,
          Missed: 0,
          canceled_by_user: false,
        },
      }),
      prisma.queue.groupBy({
        by: ["ServiceID", "TransferredServiceID", "TransferredTicket"],
        _count: true,
        where: {
          Called: 1,
          CreatedDateTime: {
            gte: startOfToday,
          },
        },
      }),
    ]);

    const totalQueue = queueGroups.reduce((acc, row) => {
      const effectiveServiceId =
        row.TransferredTicket === 1 && row.TransferredServiceID !== null
          ? row.TransferredServiceID
          : row.ServiceID;

      if (serviceIds.includes(effectiveServiceId)) {
        return acc + row._count;
      }
      return acc;
    }, 0);

    const served = servedGroups.reduce((acc, row) => {
      const effectiveServiceId =
        row.TransferredTicket === 1 && row.TransferredServiceID !== null
          ? row.TransferredServiceID
          : row.ServiceID;

      if (serviceIds.includes(effectiveServiceId)) {
        return acc + row._count;
      }
      return acc;
    }, 0);

    return NextResponse.json({
      status: "success",
      totalQueue,
      served,
    });
  } catch (error) {
    console.error("Error fetching queue stats:", error);
    return NextResponse.json(
      { status: "error", message: "Failed to fetch queue stats" },
      { status: 500 },
    );
  }
}
