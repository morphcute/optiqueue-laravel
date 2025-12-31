// src/app/api/counters/[id]/assigned-services/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

// Minimal type for what we need in the map() callback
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
        { status: 400 }
      );
    }

    // Get counter assigned services (your schema uses AssignedService..4)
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
        { status: 404 }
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
      return NextResponse.json({ status: "success", data: [] }, { status: 200 });
    }

    // ✅ Explicitly type the result so map() param is not implicit any
    const services: ServiceLite[] = await prisma.service.findMany({
      where: { ServiceID: { in: assignedIds } },
      select: { ServiceID: true, Name: true },
    });

    const servicesWithQueue = await Promise.all(
      services.map(async (service: ServiceLite) => {
        const queueCount = await prisma.queue.count({
          where: {
            ServiceID: service.ServiceID,
            Called: 0,
            Missed: 0,
            canceled_by_user: false,
          },
        });

        return {
          id: service.ServiceID,
          name: service.Name,
          queueCount,
        };
      })
    );

    return NextResponse.json(
      { status: "success", data: servicesWithQueue },
      { status: 200 }
    );
  } catch (err) {
    console.error("assigned-services error:", err);
    return NextResponse.json(
      { status: "error", message: "Failed to load assigned services" },
      { status: 500 }
    );
  }
}
