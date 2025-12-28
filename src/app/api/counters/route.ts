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

        -- Service IDs
        c.AssignedService,
        c.AssignedService1,
        c.AssignedService2,
        c.AssignedService3,
        c.AssignedService4,

        -- Service Names from JOIN
        s1.Name AS serviceName,
        s2.Name AS serviceName1,
        s3.Name AS serviceName2,
        s4.Name AS serviceName3,
        s5.Name AS serviceName4,

        -- Assigned User
        u.UserID AS assignedUserId,
        u.Name AS assignedUserName

      FROM counters c
      LEFT JOIN users u 
        ON u.AssignedCounterID = c.CountersID 
       AND u.status = 'Active'

      LEFT JOIN services s1 ON s1.ServiceID = c.AssignedService
      LEFT JOIN services s2 ON s2.ServiceID = c.AssignedService1
      LEFT JOIN services s3 ON s3.ServiceID = c.AssignedService2
      LEFT JOIN services s4 ON s4.ServiceID = c.AssignedService3
      LEFT JOIN services s5 ON s5.ServiceID = c.AssignedService4

      ORDER BY c.CountersID ASC
    `);

    return NextResponse.json({ counters: rows || [] });
  } catch (err) {
    console.error("Error fetching counters:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
