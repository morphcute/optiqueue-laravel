// src/app/api/counters/route.ts
import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import type { RowDataPacket } from "mysql2";

// ✅ GET /api/counters
export async function GET() {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(`
      SELECT 
        c.CountersID,
        c.Name AS counterName,
        c.status,
        u.UserID AS assignedUserId,
        u.Name AS assignedUserName
      FROM counters c
      LEFT JOIN users u 
        ON u.AssignedCounterID = c.CountersID 
       AND u.status = 'Active'
      ORDER BY c.CountersID ASC
    `);

    return NextResponse.json({ counters: rows || [] });
  } catch (err) {
    console.error("Error fetching counters:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
