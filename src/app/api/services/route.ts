// ============================================
// src/app/api/services/route.ts - FIXED
// ============================================
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const departmentId = searchParams.get("departmentId");
    const activeOnly = searchParams.get("activeOnly");

    // ✅ FIXED: Handle both departmentId AND activeOnly together
    if (activeOnly === "true") {
      // Build where clause dynamically
      const whereClause: any = { status: "Active" };
      
      // Add department filter if provided
      if (departmentId) {
        whereClause.departmentId = Number(departmentId);
      }

      const services = await prisma.service.findMany({
        where: whereClause,
        select: {
          ServiceID: true,
          Name: true,
          Prefix: true,
          status: true,
        },
        orderBy: { Name: "asc" },
      });
      
      // Return plain array for chat support (no wrapper)
      return NextResponse.json(services);
    }

    let services;

    if (departmentId) {
      // ✅ Filter by department + Active status
      services = await prisma.service.findMany({
        where: {
          departmentId: Number(departmentId),
          status: "Active",
        },
        include: {
          department: {
            select: {
              name: true,
            },
          },
        },
        orderBy: {
          Name: "asc",
        },
      });
    } else {
      // ✅ Get ALL services with department names
      services = await prisma.service.findMany({
        include: {
          department: {
            select: {
              name: true,
            },
          },
        },
        orderBy: {
          ServiceID: "asc",
        },
      });
    }

    // ✅ Transform EXACTLY for ServiceTable component
    const tableServices = services.map((service) => ({
      ServiceID: service.ServiceID,
      departmentId: service.departmentId,
      departmentName: service.department?.name || "No Department",
      Name: service.Name,
      DefaultNumber: service.DefaultNumber,
      Prefix: service.Prefix,
      status: service.status,
      Instructions: service.Instructions,
      datecreated: service.datecreated,
    }));

    console.log(`✅ Loaded ${tableServices.length} services`);

    return NextResponse.json({
      status: "success",
      services: tableServices,
    });
  } catch (err: any) {
    console.error("🚨 Services API error:", err.message);
    return NextResponse.json({
      status: "error",
      services: [],
    });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const departmentId = Number(body.departmentId);
    const serviceName = String(body.serviceName || "").trim();
    const prefix = String(body.prefix || "A").trim();
    const instructions = body.instructions || null;
    const defaultNumber = Number(body.defaultNumber) || 1000;

    if (!departmentId || !serviceName) {
      return NextResponse.json(
        { error: "Department ID and service name are required" },
        { status: 400 }
      );
    }

    // ✅ FIXED: Case-insensitive check using LOWER()
    const existingServices = await prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(*) as count
      FROM "services"
      WHERE "departmentId" = ${departmentId}
        AND LOWER("Name") = LOWER(${serviceName})
    `;

    const existingCount = Number(existingServices[0]?.count || 0);

    if (existingCount > 0) {
      return NextResponse.json(
        { error: "Service name already exists in this department" },
        { status: 409 }
      );
    }

    // ✅ Check department exists
    const deptExists = await prisma.department.count({
      where: { departmentId },
    });

    if (deptExists === 0) {
      return NextResponse.json(
        { error: "Department does not exist" },
        { status: 400 }
      );
    }

    // ✅ Create service with all fields
    await prisma.service.create({
      data: {
        departmentId,
        Name: serviceName,
        DefaultNumber: defaultNumber,
        Prefix: prefix,
        Instructions: instructions,
        status: "Active",
      },
    });

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (err: any) {
    console.error("🚨 POST services error:", err.message);
    return NextResponse.json(
      { error: "Failed to create service" },
      { status: 500 }
    );
  }
}