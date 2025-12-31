import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// ✅ GET /api/services
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const departmentId = searchParams.get("departmentId");

    let rows;

    if (departmentId) {
      // Filter by department
      rows = await prisma.$queryRaw<
        Array<{
          ServiceID: number;
          departmentId: number;
          Name: string;
          Instructions: string | null;
          Prefix: string | null;
          DefaultNumber: number;
          status: string;
        }>
      >`
        SELECT 
          serviceId as ServiceID,
          departmentId,
          name as Name,
          instructions as Instructions,
          prefix as Prefix,
          defaultNumber as DefaultNumber,
          status
        FROM services 
        WHERE departmentId = ${parseInt(departmentId)}
          AND status = 'Active'
        ORDER BY name ASC
      `;
    } else {
      // Get all services
      rows = await prisma.$queryRaw<
        Array<{
          ServiceID: number;
          departmentId: number;
          departmentName: string;
          Name: string;
          Instructions: string | null;
          Prefix: string | null;
          DefaultNumber: number;
          status: string;
          datecreated: Date;
        }>
      >`
        SELECT 
          s.serviceId as ServiceID,
          s.departmentId, 
          d.name as departmentName, 
          s.name as Name,
          s.instructions as Instructions,
          s.prefix as Prefix, 
          s.defaultNumber as DefaultNumber,
          s.status, 
          s.datecreated
        FROM services s
        JOIN department d ON s.departmentId = d.departmentId
        ORDER BY s.serviceId ASC
      `;
    }

    return NextResponse.json({ 
      status: "success",
      services: rows 
    });
  } catch (err) {
    console.error("Error fetching services:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// ✅ POST /api/services (keep as is)
export async function POST(request: Request) {
  try {
    const { departmentId, serviceName, instructions, prefix } = await request.json();

    if (!departmentId || !serviceName || serviceName.trim() === "") {
      return NextResponse.json(
        { error: "Department and service name are required" },
        { status: 400 }
      );
    }

    // check duplicate under same department
    const existing = await prisma.$queryRaw<
      Array<{ serviceId: number }>
    >`
      SELECT serviceId FROM services 
      WHERE departmentId = ${departmentId} 
        AND name = ${serviceName}
    `;

    if (existing.length > 0) {
      return NextResponse.json(
        { error: "Service name already exists under this department" },
        { status: 409 }
      );
    }

    // ✅ Generate defaultNumber (COUNT + 1 + "000")
    const countRows = await prisma.$queryRaw<
      Array<{ total: bigint }>
    >`
      SELECT COUNT(serviceId) as total FROM services
    `;
    const total = Number(countRows[0]?.total || 0);
    const defaultNumber = (total + 1) + "000";

    // ✅ Insert new service
    await prisma.$executeRaw`
      INSERT INTO services 
        (departmentId, name, instructions, prefix, defaultNumber, status, datecreated) 
      VALUES (${departmentId}, ${serviceName}, ${instructions || null}, ${prefix || null}, ${defaultNumber}, 'Active', NOW())
    `;

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Error adding service:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
