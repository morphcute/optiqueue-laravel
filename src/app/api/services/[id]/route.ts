import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import type { RowDataPacket } from "mysql2";

// ✅ GET /api/services/[id]
export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT s.serviceId, 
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
       WHERE s.serviceId = ?`,
      [params.id]
    );

    if (rows.length === 0) {
      return NextResponse.json({ error: "Service not found" }, { status: 404 });
    }

    return NextResponse.json({ service: rows[0] });
  } catch (err) {
    console.error("Error fetching service:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// ✅ PUT /api/services/[id] (Update service)
export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { departmentId, serviceName, instructions, prefix } =
      await request.json();

    if (!departmentId || !serviceName || serviceName.trim() === "") {
      return NextResponse.json(
        { error: "Department and service name are required" },
        { status: 400 }
      );
    }

    await pool.query(
      `UPDATE services 
       SET departmentId = ?, 
           name = ?, 
           instructions = ?, 
           prefix = ? 
       WHERE serviceId = ?`,
      [departmentId, serviceName, instructions || null, prefix || null, params.id]
    );

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Error updating service:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// ✅ DELETE /api/services/[id] (Delete service)
export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    await pool.query("DELETE FROM services WHERE serviceId = ?", [params.id]);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Error deleting service:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
