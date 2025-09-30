// src/app/api/dashboard/stats/route.ts
import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import type { RowDataPacket } from "mysql2";

export async function GET() {
  const serviceId = 1;

  try {
    const [queued] = await pool.query<RowDataPacket[]>(
      "SELECT COUNT(*) as count FROM queues WHERE ServiceID = ? AND CreatedDateTime >= CURDATE()",
      [serviceId]
    );

    const [missed] = await pool.query<RowDataPacket[]>(
      "SELECT COUNT(*) as count FROM queues WHERE ServiceID = ? AND Missed = 1 AND CreatedDateTime >= CURDATE()",
      [serviceId]
    );

    const [servedToday] = await pool.query<RowDataPacket[]>(
      "SELECT COUNT(*) as count FROM queues WHERE ServiceID = ? AND Missed = 0 AND Called = 1 AND CreatedDateTime >= CURDATE()",
      [serviceId]
    );

    const [servedTotal] = await pool.query<RowDataPacket[]>(
      "SELECT COUNT(*) as count FROM queues WHERE ServiceID = ? AND Missed = 0 AND Called = 1",
      [serviceId]
    );

    return NextResponse.json({
      todayQueued: queued[0].count,
      todayMissed: missed[0].count,
      todayServed: servedToday[0].count,
      totalServed: servedTotal[0].count,
      asOf: new Date().toISOString(),
    });
  } catch (err) {
    console.error("API error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
