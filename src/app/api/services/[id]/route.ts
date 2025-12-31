// src/app/api/services/[id]/route.ts - PRISMA CLIENT VERSION
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

// ✅ GET /api/services/[id]
export async function GET(_request: Request, context: Ctx) {
  try {
    const { id } = await context.params;

    const service = await prisma.service.findUnique({
      where: {
        ServiceID: Number(id),
      },
      include: {
        department: {
          select: {
            name: true,
          },
        },
      },
    });

    if (!service) {
      return NextResponse.json({ error: "Service not found" }, { status: 404 });
    }

    // ✅ Transform for frontend
    const serviceData = {
      ServiceID: service.ServiceID,
      departmentId: service.departmentId,
      departmentName: service.department?.name || "No Department",
      Name: service.Name,
      DefaultNumber: service.DefaultNumber,
      Prefix: service.Prefix,
      status: service.status,
      Instructions: service.Instructions,
      datecreated: service.datecreated,
    };

    return NextResponse.json({ service: serviceData });
  } catch (err: any) {
    console.error("🚨 GET service error:", err.message);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// ✅ PUT /api/services/[id]
export async function PUT(request: Request, context: Ctx) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const { departmentId, Name, DefaultNumber, Prefix, status, Instructions } = body;

    // ✅ Validate required fields
    if (!Name?.trim()) {
      return NextResponse.json(
        { error: "Service name is required" },
        { status: 400 }
      );
    }

    await prisma.service.update({
      where: {
        ServiceID: Number(id),
      },
      data: {
        departmentId: Number(departmentId),
        Name: Name.trim(),
        DefaultNumber: Number(DefaultNumber) || 1000,
        Prefix: Prefix || "A",
        status: status || "Active",
        Instructions: Instructions || null,
      },
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("🚨 PUT service error:", err.message);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// ✅ DELETE /api/services/[id]
export async function DELETE(_request: Request, context: Ctx) {
  try {
    const { id } = await context.params;

    const deletedService = await prisma.service.delete({
      where: {
        ServiceID: Number(id),
      },
    });

    return NextResponse.json({ success: true, deleted: deletedService.ServiceID });
  } catch (err: any) {
    console.error("🚨 DELETE service error:", err.message);
    return NextResponse.json({ error: "Service not found or delete failed" }, { status: 500 });
  }
}
