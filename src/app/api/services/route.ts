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
          "serviceId" as "ServiceID",
          "departmentId",
          "name" as "Name",
          "instructions" as "Instructions",
          "prefix" as "Prefix",
          "defaultNumber" as "DefaultNumber",
          "status"
        FROM "services" 
        WHERE "departmentId" = ${Number(departmentId)}
          AND "status" = 'Active'
        ORDER BY "name" ASC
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
          s."serviceId" as "ServiceID",
          s."departmentId", 
          d."name" as "departmentName", 
          s."name" as "Name",
          s."instructions" as "Instructions",
          s."prefix" as "Prefix", 
          s."defaultNumber" as "DefaultNumber",
          s."status", 
          s."datecreated"
        FROM "services" s
        JOIN "department" d ON s."departmentId" = d."departmentId"
        ORDER BY s."serviceId" ASC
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

// ✅ POST /api/services (Postgres-safe)
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const departmentId = Number(body.departmentId);
    const serviceName = String(body.serviceName || "").trim();
    const instructions = body.instructions === undefined || body.instructions === null 
      ? null 
      : String(body.instructions);
    const prefix = body.prefix === undefined || body.prefix === null 
      ? null 
      : String(body.prefix);

    if (!departmentId || !serviceName) {
      return NextResponse.json(
        { error: "Department and service name are required" },
        { status: 400 }
      );
    }

    // ✅ Case-insensitive duplicate check
    const existing = await prisma.$queryRaw<Array<{ serviceid: number }>>`
      SELECT "serviceId" as serviceid
      FROM "services"
      WHERE "departmentId" = ${departmentId}
        AND LOWER("name") = LOWER(${serviceName})
      LIMIT 1
    `;

    if (existing.length > 0) {
      return NextResponse.json(
        { error: "Service name already exists under this department" },
        { status: 409 }
      );
    }

    // ✅ Numeric defaultNumber (Postgres int)
    const countRows = await prisma.$queryRaw<Array<{ total: bigint }>>`
      SELECT COUNT("serviceId") as total FROM "services"
    `;
    const total = Number(countRows[0]?.total || 0);
    const defaultNumber = Number(`${total + 1}000`);

    // ✅ Insert with CURRENT_TIMESTAMP (Postgres)
    await prisma.$executeRaw`
      INSERT INTO "services"
        ("departmentId", "name", "instructions", "prefix", "defaultNumber", "status", "datecreated")
      VALUES
        (${departmentId}, ${serviceName}, ${instructions}, ${prefix}, ${defaultNumber}, 'Active', CURRENT_TIMESTAMP)
    `;

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Error adding service:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
