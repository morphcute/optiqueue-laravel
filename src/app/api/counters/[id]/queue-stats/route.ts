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

    // today window
    const now = new Date();
    const startOfDay = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    const endOfDay = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
    );

    const [queueGroups, servedGroups] = await Promise.all([
      prisma.queue.groupBy({
        by: ["ServiceID", "TransferredServiceID", "TransferredTicket"],
        _count: true,
        where: {
          Called: 0,
          Missed: 0,
          canceled_by_user: false,
          CreatedDateTime: {
            gte: startOfDay,
            lt: endOfDay,
          },
          OR: [
            {
              TransferredTicket: 0,
              ServiceID: { in: serviceIds },
            },
            {
              TransferredTicket: 1,
              TransferredServiceID: { in: serviceIds },
            },
          ],
        },
      }),
      prisma.queue.groupBy({
        by: ["ServiceID", "TransferredServiceID", "TransferredTicket"],
        _count: true,
        where: {
          Called: 1,
          CreatedDateTime: {
            gte: startOfDay,
            lt: endOfDay,
          },
          OR: [
            {
              TransferredTicket: 0,
              ServiceID: { in: serviceIds },
            },
            {
              TransferredTicket: 1,
              TransferredServiceID: { in: serviceIds },
            },
          ],
        },
      }),
    ]);

    const totalQueue = queueGroups.reduce((acc, row) => acc + row._count, 0);
    const served = servedGroups.reduce((acc, row) => acc + row._count, 0);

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
