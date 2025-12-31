// app/api/counter-details/[id]/route.ts  (example path)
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
        service: true, // gets the main AssignedService relation (as in your code)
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
    ].filter((sid) => sid > 0);

    // Run both counts in parallel (minor speedup)
    const [totalQueue, totalServed] = await Promise.all([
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
