import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type CounterLite = {
  CountersID: number;
  Name: string;
  status: string;
  AssignedService: number;
  AssignedService1: number;
  AssignedService2: number;
  AssignedService3: number;
  AssignedService4: number;
};

type ServiceLite = {
  ServiceID: number;
  Name: string;
};

type UserLite = {
  UserID: number;
  Name: string;
  AssignedCounterID: number;
};

// ✅ GET /api/counters - OPTIMIZED
export async function GET() {
  try {
    const startTime = performance.now();

    const counters: CounterLite[] = await prisma.counter.findMany({
      select: {
        CountersID: true,
        Name: true,
        status: true,
        AssignedService: true,
        AssignedService1: true,
        AssignedService2: true,
        AssignedService3: true,
        AssignedService4: true,
      },
      orderBy: { CountersID: "asc" },
    });

    const endTime = performance.now();
    console.log(`Fetched counters in ${(endTime - startTime).toFixed(2)}ms`);

    // 🔥 OPTIMIZATION 2: Get all service IDs at once
    const serviceIds = new Set<number>();
    for (const counter of counters) {
      if (counter.AssignedService) serviceIds.add(counter.AssignedService);
      if (counter.AssignedService1) serviceIds.add(counter.AssignedService1);
      if (counter.AssignedService2) serviceIds.add(counter.AssignedService2);
      if (counter.AssignedService3) serviceIds.add(counter.AssignedService3);
      if (counter.AssignedService4) serviceIds.add(counter.AssignedService4);
    }

    const services: ServiceLite[] = await prisma.service.findMany({
      where: { ServiceID: { in: Array.from(serviceIds) } },
      select: { ServiceID: true, Name: true },
    });

    const serviceMap = new Map<number, string>(
      services.map((s: ServiceLite) => [s.ServiceID, s.Name])
    );

    const users: UserLite[] = await prisma.user.findMany({
      where: {
        status: "Active",
        AssignedCounterID: {
          in: counters.map((c: CounterLite) => c.CountersID), // ✅ no implicit any
        },
      },
      select: { UserID: true, Name: true, AssignedCounterID: true },
    });

    const userMap = new Map<number, UserLite>(
      users.map((u: UserLite) => [u.AssignedCounterID, u])
    );

    const result = counters.map((counter: CounterLite) => ({
      CountersID: counter.CountersID,
      counterName: counter.Name,
      status: counter.status,
      AssignedService: counter.AssignedService,
      AssignedService1: counter.AssignedService1,
      AssignedService2: counter.AssignedService2,
      AssignedService3: counter.AssignedService3,
      AssignedService4: counter.AssignedService4,
      serviceName: serviceMap.get(counter.AssignedService) || null,
      serviceName1: serviceMap.get(counter.AssignedService1) || null,
      serviceName2: serviceMap.get(counter.AssignedService2) || null,
      serviceName3: serviceMap.get(counter.AssignedService3) || null,
      serviceName4: serviceMap.get(counter.AssignedService4) || null,
      assignedUserId: userMap.get(counter.CountersID)?.UserID || null,
      assignedUserName: userMap.get(counter.CountersID)?.Name || null,
    }));

    return NextResponse.json({ counters: result });
  } catch (err) {
    console.error("Error fetching counters:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// ✅ POST /api/counters - OPTIMIZED
export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const { counterName, assignedService, extraServices } = body as {
      counterName?: string;
      assignedService?: string | number;
      extraServices?: Array<string | number>;
    };

    if (!counterName || counterName.trim() === "") {
      return NextResponse.json({ error: "Counter name is required" }, { status: 400 });
    }

    const existing = await prisma.counter.count({
      where: { Name: counterName.trim() },
    });

    if (existing > 0) {
      return NextResponse.json({ error: "Counter name already exists" }, { status: 409 });
    }

    if (!assignedService || String(assignedService).trim() === "") {
      return NextResponse.json({ error: "Main service is required" }, { status: 400 });
    }

    const service1 = parseInt(String(assignedService), 10);
    const service2 = extraServices?.[0] ? parseInt(String(extraServices[0]), 10) : 0;
    const service3 = extraServices?.[1] ? parseInt(String(extraServices[1]), 10) : 0;
    const service4 = extraServices?.[2] ? parseInt(String(extraServices[2]), 10) : 0;

    const serviceExists = await prisma.service.count({
      where: { ServiceID: service1 },
    });

    if (serviceExists === 0) {
      return NextResponse.json({ error: "Selected service does not exist" }, { status: 400 });
    }

    await prisma.counter.create({
      data: {
        Name: counterName.trim(),
        AssignedService: service1,
        AssignedService1: service2,
        AssignedService2: service3,
        AssignedService3: service4,
        AssignedService4: 0,
        status: "Active",
      },
    });

    return NextResponse.json(
      { success: true, message: "Counter added successfully" },
      { status: 201 }
    );
  } catch (err) {
    console.error("❌ Error in POST /api/counters:", err);
    const errorMessage = err instanceof Error ? err.message : JSON.stringify(err);

    return NextResponse.json(
      { error: "Failed to add counter", details: errorMessage },
      { status: 500 }
    );
  }
}
