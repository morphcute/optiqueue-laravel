// src/app/api/queue/route.ts
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

type QueueRow = {
  QueueID: number;
  TicketNumber: string | null;
  ServiceName: string | null;
  CreatedDateTime: Date;
  Status: string;
  CalledDateTime: Date | null;
};

// Helper: get start/end of "today" in Asia/Manila as JS Date
function getManilaDayBounds() {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  const [{ value: year }, , { value: month }, , { value: day }] =
    formatter.formatToParts(now);

  const startManila = new Date(`${year}-${month}-${day}T00:00:00+08:00`);
  const endManila = new Date(`${year}-${month}-${day}T23:59:59.999+08:00`);

  return { startManila, endManila };
}

export async function GET() {
  try {
    const { startManila, endManila } = getManilaDayBounds();

    // 1) Mark all queues created before today's Manila midnight as missed
    await prisma.$executeRaw`
      UPDATE queues
      SET Missed = 1
      WHERE Missed = 0
        AND Called = 0
        AND CreatedDateTime < ${startManila}
    `;

    // 2) Fetch only today's queues (Manila day) + today's calls
    const rows = await prisma.$queryRaw<QueueRow[]>`
      SELECT 
        q.QueueID         AS "QueueID",
        q.TicketNumber    AS "TicketNumber",
        s.Name            AS "ServiceName",
        q.CreatedDateTime AS "CreatedDateTime",
        CASE
          WHEN c.CallID IS NOT NULL THEN 'Called'
          WHEN q.Missed = 1 THEN 'Missed'
          ELSE 'Waiting'
        END               AS "Status",
        c.CalledDateTime  AS "CalledDateTime"
      FROM queues q
      LEFT JOIN calls c ON q.QueueID = c.QueueID
      JOIN services s ON q.ServiceID = s.ServiceID
      WHERE q.CreatedDateTime >= ${startManila}
        AND q.CreatedDateTime <= ${endManila}
        AND q.Missed = 0

      UNION

      SELECT 
        q.QueueID         AS "QueueID",
        q.TicketNumber    AS "TicketNumber",
        s.Name            AS "ServiceName",
        q.CreatedDateTime AS "CreatedDateTime",
        'Called'          AS "Status",
        c.CalledDateTime  AS "CalledDateTime"
      FROM calls c
      LEFT JOIN queues q ON c.QueueID = q.QueueID
      LEFT JOIN services s ON q.ServiceID = s.ServiceID
      WHERE c.CalledDateTime >= ${startManila}
        AND c.CalledDateTime <= ${endManila}

      ORDER BY "CreatedDateTime" ASC
    `;

    // 3) Deduplicate by QueueID
    const map = new Map<number, QueueRow>();
    for (const row of rows) {
      if (!map.has(row.QueueID)) {
        map.set(row.QueueID, row);
      }
    }
    const uniqueRows = Array.from(map.values());

    return NextResponse.json({ queues: uniqueRows });
  } catch (err: any) {
    console.error("Queue API error:", err.message);
    return NextResponse.json(
      { error: "Database query failed", details: err.message },
      { status: 500 }
    );
  }
}
