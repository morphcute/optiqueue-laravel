import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// ✅ GET /api/counters - OPTIMIZED
export async function GET() {
  try {
    const startTime = performance.now();

    // 🔥 OPTIMIZATION 1: Use Prisma relations instead of raw SQL with 5 JOINs
    const counters = await prisma.counter.findMany({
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
      orderBy: {
        CountersID: "asc",
      },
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

    // Get all services in ONE query
    const services = await prisma.service.findMany({
      where: {
        ServiceID: {
          in: Array.from(serviceIds),
        },
      },
      select: {
        ServiceID: true,
        Name: true,
      },
    });

    const serviceMap = new Map(services.map((s) => [s.ServiceID, s.Name]));

    // Get all active users assigned to counters
    const users = await prisma.user.findMany({
      where: {
        status: "Active",
        AssignedCounterID: {
          in: counters.map((c) => c.CountersID),
        },
      },
      select: {
        UserID: true,
        Name: true,
        AssignedCounterID: true,
      },
    });

    const userMap = new Map(users.map((u) => [u.AssignedCounterID, u]));

    // 🔥 OPTIMIZATION 3: Transform in memory
    const result = counters.map((counter) => ({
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

    return NextResponse.json({ counters: result || [] });
  } catch (err) {
    console.error("Error fetching counters:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// ✅ POST /api/counters - OPTIMIZED
export async function POST(request: Request) {
  try {
    const body = await request.json();
    console.log("POST /api/counters - Received body:", body);

    const { counterName, assignedService, extraServices } = body;

    // Validate input
    if (!counterName || counterName.trim() === "") {
      console.log("Validation failed: Counter name is empty");
      return NextResponse.json(
        { error: "Counter name is required" },
        { status: 400 }
      );
    }

    // 🔥 OPTIMIZATION: Use Prisma to check existence (better than raw query)
    const existing = await prisma.counter.count({
      where: {
        Name: counterName.trim(),
      },
    });

    if (existing > 0) {
      console.log("Validation failed: Counter name already exists");
      return NextResponse.json(
        { error: "Counter name already exists" },
        { status: 409 }
      );
    }

    // Main service is required
    if (!assignedService || assignedService === "") {
      console.log("Validation failed: Main service is required");
      return NextResponse.json(
        { error: "Main service is required" },
        { status: 400 }
      );
    }

    // Parse services (use 0 for empty)
    const service1 = parseInt(String(assignedService));
    const service2 = extraServices?.[0] ? parseInt(String(extraServices[0])) : 0;
    const service3 = extraServices?.[1] ? parseInt(String(extraServices[1])) : 0;
    const service4 = extraServices?.[2] ? parseInt(String(extraServices[2])) : 0;

    console.log("Parsed services:", { service1, service2, service3, service4 });

    // 🔥 OPTIMIZATION: Use Prisma to verify service exists
    const serviceExists = await prisma.service.count({
      where: {
        ServiceID: service1,
      },
    });

    if (serviceExists === 0) {
      console.log("Service validation failed: Service", service1, "does not exist");
      return NextResponse.json(
        { error: "Selected service does not exist" },
        { status: 400 }
      );
    }

    console.log("Service validation passed. Inserting counter...");

    // 🔥 OPTIMIZATION: Use Prisma create instead of raw execute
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

    console.log("✅ Counter inserted successfully");

    return NextResponse.json(
      { success: true, message: "Counter added successfully" },
      { status: 201 }
    );
  } catch (err) {
    console.error("❌ Error in POST /api/counters:", err);
    const errorMessage = err instanceof Error ? err.message : JSON.stringify(err);

    console.error("Full error details:", { errorMessage });

    return NextResponse.json(
      {
        error: "Failed to add counter",
        details: errorMessage,
      },
      { status: 500 }
    );
  }
}