// src/app/api/services/[id]/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

type ServiceRow = {
  serviceId: number;
  departmentId: number;
  departmentName: string;
  serviceName: string;
  instructions: string | null;
  prefix: string | null;
  defaultNumber: number;
  status: string;
  datecreated: Date;
};

// ✅ GET /api/services/[id]
export async function GET(_request: Request, context: Ctx) {
  try {
    const { id } = await context.params;

    const rows = await prisma.$queryRaw<ServiceRow[]>`
      SELECT s.serviceId,
             s.departmentId,
             d.name AS departmentName,
             s.name AS serviceName,
             s.instructions,
             s.prefix,
             s.defaultNumber,
             s.status,
             s.datecreated
      FROM services s
      JOIN department d ON s.departmentId = d.departmentId
      WHERE s.serviceId = ${parseInt(id, 10)}
    `;

    if (rows.length === 0) {
      return NextResponse.json({ error: "Service not found" }, { status: 404 });
    }

    return NextResponse.json({ service: rows[0] }, { status: 200 });
  } catch (err) {
    console.error("Error fetching service:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// ✅ PUT /api/services/[id]
export async function PUT(request: Request, context: Ctx) {
  try {
    const { id } = await context.params;
    const { departmentId, serviceName, instructions, prefix } = await request.json();

    if (!departmentId || !serviceName || serviceName.trim() === "") {
      return NextResponse.json(
        { error: "Department and service name are required" },
        { status: 400 }
      );
    }

    await prisma.$executeRaw`
      UPDATE services
      SET departmentId = ${departmentId},
          name = ${serviceName},
          instructions = ${instructions || null},
          prefix = ${prefix || null}
      WHERE serviceId = ${parseInt(id, 10)}
    `;

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (err) {
    console.error("Error updating service:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// ✅ DELETE /api/services/[id]
export async function DELETE(_request: Request, context: Ctx) {
  try {
    const { id } = await context.params;

    await prisma.$executeRaw`
      DELETE FROM services WHERE serviceId = ${parseInt(id, 10)}
    `;

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (err) {
    console.error("Error deleting service:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
