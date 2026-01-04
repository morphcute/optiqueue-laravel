// src/app/api/counters/[id]/assigned-services/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

type ServiceLite = {
  ServiceID: number;
  Name: string;
};

export async function GET(_req: NextRequest, context: Ctx) {
  try {
    const { id } = await context.params;
    const counterId = Number(id);

    if (!Number.isFinite(counterId) || counterId <= 0) {
      return NextResponse.json(
        { status: "error", message: "Invalid counter id" },
        { status: 400 },
      );
    }

    // Get counter assigned services
    const counter = await prisma.counter.findUnique({
      where: { CountersID: counterId },
      select: {
        AssignedService: true,
        AssignedService1: true,
        AssignedService2: true,
        AssignedService3: true,
        AssignedService4: true,
      },
    });

    if (!counter) {
      return NextResponse.json(
        { status: "error", message: "Counter not found" },
        { status: 404 },
      );
    }

    const assignedIds = [
      counter.AssignedService,
      counter.AssignedService1,
      counter.AssignedService2,
      counter.AssignedService3,
      counter.AssignedService4,
    ].filter((n): n is number => typeof n === "number" && n > 0);

    if (assignedIds.length === 0) {
      return NextResponse.json(
        { status: "success", data: [] },
        { status: 200 },
      );
    }

    const services: ServiceLite[] = await prisma.service.findMany({
      where: { ServiceID: { in: assignedIds } },
      select: { ServiceID: true, Name: true },
      orderBy: { ServiceID: "asc" },
    });

    // ----- NEW: restrict to today's queues only -----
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

    // Count queue items by effective service, only today's waiting tickets
    const grouped = await prisma.queue.groupBy({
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
        // Optional: only active services
        service: {
          status: "Active",
        },
      },
    });

    const servicesWithQueue = services.map((service) => {
      const sid = service.ServiceID;

      const queueCount = grouped.reduce((acc, row) => {
        // original tickets
        if (row.TransferredTicket === 0 && row.ServiceID === sid) {
          return acc + row._count;
        }
        // transferred tickets whose new service is this one
        if (
          row.TransferredTicket === 1 &&
          row.TransferredServiceID === sid
        ) {
          return acc + row._count;
        }
        return acc;
      }, 0);

      return {
        id: service.ServiceID, // used in UI as service.id
        name: service.Name,
        queueCount,
      };
    });

    return NextResponse.json(
      { status: "success", data: servicesWithQueue },
      { status: 200 },
    );
  } catch (err) {
    console.error("assigned-services error:", err);
    return NextResponse.json(
      { status: "error", message: "Failed to load assigned services" },
      { status: 500 },
    );
  }
}
