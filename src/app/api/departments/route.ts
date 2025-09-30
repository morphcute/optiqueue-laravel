import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import type { RowDataPacket } from "mysql2";

// GET /api/departments
export async function GET() {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM department"
    );
    return NextResponse.json({ departments: rows });
  } catch (err) {
    console.error("Error fetching departments:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// POST /api/departments
export async function POST(request: Request) {
  try {
    const { name } = await request.json();

    if (!name || name.trim() === "") {
      return NextResponse.json(
        { error: "Department name is required" },
        { status: 400 }
      );
    }

    // check if name already exists
    const [existing] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM department WHERE name = ?",
      [name]
    );

    if (existing.length > 0) {
      return NextResponse.json(
        { error: "Department name has already been taken" },
        { status: 409 }
      );
    }

    // insert new department
    await pool.query(
      "INSERT INTO department (name, status, datecreated) VALUES (?, 'Active', NOW())",
      [name]
    );

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Error adding department:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
