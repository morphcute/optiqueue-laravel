import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import type { RowDataPacket } from "mysql2";

// GET /api/departments/[id]
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params; // ✅ await params

    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM department WHERE departmentId = ?",
      [id]
    );

    if (!rows || rows.length === 0) {
      return NextResponse.json({ error: "Department not found" }, { status: 404 });
    }

    return NextResponse.json(rows[0]);
  } catch (err) {
    console.error("Error fetching department:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// PUT /api/departments/[id]
export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params; // ✅ await params
    const body = await request.json();
    const { name, status } = body;

    await pool.query("UPDATE department SET name = ?, status = ? WHERE departmentId = ?", [
      name,
      status,
      id,
    ]);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Error updating department:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// DELETE /api/departments/[id]
export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params; // ✅ await params

    await pool.query("DELETE FROM department WHERE departmentId = ?", [id]);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Error deleting department:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
