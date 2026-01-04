// app/api/counter-details/[id]/route.ts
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
      include: {
        service: true,
      },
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
    ].filter((sid) => typeof sid === "number" && sid > 0);

    if (serviceIds.length === 0) {
      return NextResponse.json({
        status: "success",
        counterName: counter.Name,
        assignedServiceName: counter.service?.Name || "No Service",
        totalQueue: 0,
        totalServed: 0,
      });
    }

    // today's window (same pattern as other API)
    const now = new Date();
    const startOfDay = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );
    const endOfDay = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1
    );

    // total waiting today for this counter's services (including transferred)
    const [waitingGrouped, totalServed] = await Promise.all([
      prisma.queue.groupBy({
        by: ["ServiceID", "TransferredServiceID", "TransferredTicket"],
        _count: true,
        where: {
          CreatedDateTime: {
            gte: startOfDay,
            lt: endOfDay,
          },
          Called: 0,
          Missed: 0,
          canceled_by_user: false,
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
      prisma.queue.count({
        where: {
          CreatedDateTime: {
            gte: startOfDay,
            lt: endOfDay,
          },
          Called: 1,
          ServiceID: { in: serviceIds },
        },
      }),
    ]);

    const totalQueue = waitingGrouped.reduce((sum, row) => sum + row._count, 0);

    return NextResponse.json({
      status: "success",
      counterName: counter.Name,
      assignedServiceName: counter.service?.Name || "No Service",
      totalQueue,
      totalServed,
    });
  } catch (error) {
    console.error("Error fetching counter details:", error);
    return NextResponse.json(
      { status: "error", message: "Failed to fetch counter details" },
      { status: 500 }
    );
  }
}
