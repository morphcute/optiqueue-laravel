// src/app/api/queue/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const rows = await prisma.$queryRaw<
      Array<{
        QueueID: number;
        TicketNumber: string;
        ServiceName: string;
        CreatedDateTime: Date;
        Status: string;
        CalledDateTime: Date | null;
      }>
    >`
      SELECT 
        q.QueueID,
        q.TicketNumber,
        s.Name AS ServiceName,
        q.CreatedDateTime,
        CASE
          WHEN c.CallID IS NOT NULL THEN 'Called'
          WHEN q.Missed = 1 THEN 'Missed'
          ELSE 'Waiting'
        END AS Status,
        c.CalledDateTime
      FROM queues q
      LEFT JOIN calls c ON q.QueueID = c.QueueID
      JOIN services s ON q.ServiceID = s.ServiceID
      WHERE q.CreatedDateTime >= CURDATE()
        AND q.CreatedDateTime < CURDATE() + INTERVAL 1 DAY

      UNION

      SELECT 
        q.QueueID,
        q.TicketNumber,
        s.Name AS ServiceName,
        q.CreatedDateTime,
        'Called' AS Status,
        c.CalledDateTime
      FROM calls c
      LEFT JOIN queues q ON c.QueueID = q.QueueID
      LEFT JOIN services s ON q.ServiceID = s.ServiceID
      WHERE c.CalledDateTime >= CURDATE()
        AND c.CalledDateTime < CURDATE() + INTERVAL 1 DAY

      ORDER BY CreatedDateTime ASC
    `;

    return NextResponse.json({ queues: rows });
  } catch (err: any) {
    console.error("Queue API error:", err.message);
    return NextResponse.json(
      { error: "Database query failed", details: err.message },
      { status: 500 }
    );
  }
}
