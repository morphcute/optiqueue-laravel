// app/api/counters/[id]/route.ts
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

    const services = await prisma.service.findMany({
      where: { ServiceID: { in: serviceIds } },
      select: { ServiceID: true, Name: true },
    });

    const servicesWithQueue = await Promise.all(
      services.map(async (service) => {
        const queueCount = await prisma.queue.count({
          where: {
            ServiceID: service.ServiceID,
            Called: 0,
            Missed: 0,
          },
        });

        return {
          id: service.ServiceID,
          name: service.Name,
          queueCount,
        };
      })
    );

    return NextResponse.json({ status: "success", data: servicesWithQueue });
  } catch (error) {
    console.error("Error fetching assigned services:", error);
    return NextResponse.json(
      { status: "error", message: "Failed to fetch assigned services" },
      { status: 500 }
    );
  }
}
