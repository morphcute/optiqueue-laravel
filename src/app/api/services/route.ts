import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import type { RowDataPacket } from "mysql2";

// ✅ GET /api/services
export async function GET() {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT s.serviceId, s.departmentId, d.name as departmentName, 
              s.name as serviceName, s.instructions, s.prefix, 
              s.defaultNumber, s.status, s.datecreated
       FROM services s
       JOIN department d ON s.departmentId = d.departmentId
       ORDER BY s.serviceId ASC`
    );

    return NextResponse.json({ services: rows });
  } catch (err) {
    console.error("Error fetching services:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// ✅ POST /api/services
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
    const [existing] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM services WHERE departmentId = ? AND name = ?",
      [departmentId, serviceName]
    );

    if (existing.length > 0) {
      return NextResponse.json(
        { error: "Service name already exists under this department" },
        { status: 409 }
      );
    }

    // ✅ Generate defaultNumber (COUNT + 1 + "000")
    const [countRows] = await pool.query<RowDataPacket[]>(
      "SELECT COUNT(serviceId) as total FROM services"
    );
    const total = countRows[0]?.total || 0;
    const defaultNumber = (total + 1) + "000";

    // ✅ Insert new service
    await pool.query(
      `INSERT INTO services 
        (departmentId, name, instructions, prefix, defaultNumber, status, datecreated) 
       VALUES (?, ?, ?, ?, ?, 'Active', NOW())`,
      [departmentId, serviceName, instructions || null, prefix || null, defaultNumber]
    );

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Error adding service:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
