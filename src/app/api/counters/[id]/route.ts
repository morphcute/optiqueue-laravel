import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import type { RowDataPacket } from "mysql2";

// ✅ GET /api/counters/[id]
export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> } // 👈 mark params as Promise
) {
  try {
    const { id } = await context.params; // 👈 await here

    const [rows] = await pool.query<RowDataPacket[]>(
      `
      SELECT 
        c.CountersID,
        c.Name as counterName,
        c.status,
        c.AssignedService,
        c.AssignedService1,
        c.AssignedService2,
        c.AssignedService3,
        c.AssignedService4,
        s0.Name as AssignedServiceName,
        s1.Name as AssignedService1Name,
        s2.Name as AssignedService2Name,
        s3.Name as AssignedService3Name,
        s4.Name as AssignedService4Name
      FROM counters c
      LEFT JOIN services s0 ON c.AssignedService = s0.ServiceID
      LEFT JOIN services s1 ON c.AssignedService1 = s1.ServiceID
      LEFT JOIN services s2 ON c.AssignedService2 = s2.ServiceID
      LEFT JOIN services s3 ON c.AssignedService3 = s3.ServiceID
      LEFT JOIN services s4 ON c.AssignedService4 = s4.ServiceID
      WHERE c.CountersID = ?
      `,
      [id]
    );

    if (rows.length === 0) {
      return NextResponse.json(
        { error: "Counter not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ counter: rows[0] });
  } catch (err) {
    console.error("Error fetching counter:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// ✅ PUT /api/counters/[id]
export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> } // 👈 mark params as Promise
) {
  try {
    const { id } = await context.params; // 👈 await here
    const { counterName, assignedService, extraServices } = await req.json();

    const extras = Array.isArray(extraServices) ? extraServices : [];

    const s1 = extras[0] || 0;
    const s2 = extras[1] || 0;
    const s3 = extras[2] || 0;
    const s4 = extras[3] || 0;

    await pool.query(
      `
      UPDATE counters 
      SET Name=?, AssignedService=?, AssignedService1=?, AssignedService2=?, AssignedService3=?, AssignedService4=?
      WHERE CountersID=?
      `,
      [counterName, assignedService || 0, s1, s2, s3, s4, id]
    );

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Error updating counter:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// ✅ DELETE /api/counters/[id]
export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> } // 👈 mark params as Promise
) {
  try {
    const { id } = await context.params; // 👈 await here

    await pool.query(`DELETE FROM counters WHERE CountersID = ?`, [id]);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Error deleting counter:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
