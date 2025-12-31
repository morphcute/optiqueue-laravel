import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// ✅ GET /api/counters/[id] - Fetch single counter with service details
export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const counterId = parseInt(id);

    if (isNaN(counterId)) {
      return NextResponse.json(
        { error: "Invalid counter ID" },
        { status: 400 }
      );
    }

    const counter = await prisma.counter.findUnique({
      where: { CountersID: counterId },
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
    });

    if (!counter) {
      return NextResponse.json(
        { error: "Counter not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      counter: {
        CountersID: counter.CountersID,
        counterName: counter.Name,
        status: counter.status,
        AssignedService: counter.AssignedService,
        AssignedService1: counter.AssignedService1,
        AssignedService2: counter.AssignedService2,
        AssignedService3: counter.AssignedService3,
        AssignedService4: counter.AssignedService4,
      },
    });
  } catch (err) {
    console.error("❌ Error fetching counter:", err);
    return NextResponse.json(
      { error: "Database error" },
      { status: 500 }
    );
  }
}

// ✅ PUT /api/counters/[id] - Update counter
export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const counterId = parseInt(id);

    if (isNaN(counterId)) {
      return NextResponse.json(
        { error: "Invalid counter ID" },
        { status: 400 }
      );
    }

    const body = await req.json();
    const { counterName, assignedService, extraServices } = body;

    // Validate counter name
    if (!counterName || counterName.trim() === "") {
      return NextResponse.json(
        { error: "Counter name is required" },
        { status: 400 }
      );
    }

    // Check if name already exists (excluding current counter)
    const existing = await prisma.counter.count({
      where: {
        Name: counterName.trim(),
        CountersID: { not: counterId },
      },
    });

    if (existing > 0) {
      return NextResponse.json(
        { error: "Counter name already exists" },
        { status: 409 }
      );
    }

    // Parse service IDs
    const service1 = assignedService ? parseInt(assignedService, 10) : 0;
    const service2 = extraServices?.[0] ? parseInt(extraServices[0], 10) : 0;
    const service3 = extraServices?.[1] ? parseInt(extraServices[1], 10) : 0;
    const service4 = extraServices?.[2] ? parseInt(extraServices[2], 10) : 0;

    // Validate main service exists
    if (service1 > 0) {
      const serviceExists = await prisma.service.count({
        where: { ServiceID: service1 },
      });

      if (serviceExists === 0) {
        return NextResponse.json(
          { error: "Selected service does not exist" },
          { status: 400 }
        );
      }
    }

    // Update counter
    await prisma.counter.update({
      where: { CountersID: counterId },
      data: {
        Name: counterName.trim(),
        AssignedService: service1,
        AssignedService1: service2,
        AssignedService2: service3,
        AssignedService3: service4,
        AssignedService4: 0,
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("❌ Error updating counter:", err);
    return NextResponse.json(
      { error: "Database error", details: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}

// ✅ DELETE /api/counters/[id] - Delete counter
export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const counterId = parseInt(id);

    if (isNaN(counterId)) {
      return NextResponse.json(
        { error: "Invalid counter ID" },
        { status: 400 }
      );
    }

    // Check if counter exists
    const counter = await prisma.counter.findUnique({
      where: { CountersID: counterId },
    });

    if (!counter) {
      return NextResponse.json(
        { error: "Counter not found" },
        { status: 404 }
      );
    }

    // Delete counter
    await prisma.counter.delete({
      where: { CountersID: counterId },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("❌ Error deleting counter:", err);
    return NextResponse.json(
      { error: "Database error", details: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}