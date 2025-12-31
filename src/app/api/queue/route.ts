// src/app/api/queue/route.ts - ✅ VERCEL + POSTGRES
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type QueueRow = {
  QueueID: number;
  TicketNumber: string | null;
  ServiceName: string | null;
  CreatedDateTime: Date;
  Status: string;
  CalledDateTime: Date | null;
};

function getManilaDayBounds() {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric", month: "2-digit", day: "2-digit",
  });
  const [{ value: year }, , { value: month }, , { value: day }] = formatter.formatToParts(now);
  return {
    startManila: new Date(`${year}-${month}-${day}T00:00:00+08:00`),
    endManila: new Date(`${year}-${month}-${day}T23:59:59.999+08:00`)
  };
}

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { startManila, endManila } = getManilaDayBounds();
    
    // ✅ DEBUG LOGS (Vercel Functions tab)
    console.log("🕐 Vercel Queue API - Manila bounds:", {
      start: startManila.toISOString(),
      end: endManila.toISOString()
    });

    // Mark missed queues
    await prisma.$executeRaw`
      UPDATE "queues" SET "Missed" = 1 
      WHERE "Missed" = 0 AND "Called" = 0 AND "CreatedDateTime" < ${startManila}
    `;

    const rows = await prisma.$queryRaw<QueueRow[]>`
      SELECT 
        q."QueueID", q."TicketNumber", s."Name" AS "ServiceName",
        q."CreatedDateTime", 
        CASE 
          WHEN c."CallID" IS NOT NULL THEN 'Called'
          WHEN q."Missed" = 1 THEN 'Missed' 
          ELSE 'Waiting' 
        END AS "Status",
        c."CalledDateTime"
      FROM "queues" q
      LEFT JOIN "calls" c ON q."QueueID" = c."QueueID"
      JOIN "services" s ON q."ServiceID" = s."ServiceID"
      WHERE q."CreatedDateTime" >= ${startManila} 
        AND q."CreatedDateTime" <= ${endManila}
        AND q."Missed" = 0
      ORDER BY q."CreatedDateTime" ASC
    `;

    const map = new Map<number, QueueRow>();
    for (const row of rows) {
      if (!map.has(row.QueueID)) map.set(row.QueueID, row);
    }
    const uniqueRows = Array.from(map.values());

    console.log("📊 Vercel Queue result:", { rawCount: rows.length, unique: uniqueRows.length });

    return NextResponse.json({ 
      queues: uniqueRows,
      debug: { startManila: startManila.toISOString(), count: uniqueRows.length }
    });
  } catch (err: any) {
    console.error("Vercel Queue API error:", err.message);
    return NextResponse.json({ error: "Failed", details: err.message }, { status: 500 });
  }
}
