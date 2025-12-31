// src/app/(admin)/call/queue/page.tsx - ✅ VERCEL DIRECT PRISMA
import QueueTable, { Queue } from "components/call/queue-table";
import { prisma } from "@/lib/prisma";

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

async function getQueueData(): Promise<Queue[]> {
  try {
    const { startManila, endManila } = getManilaDayBounds();
    
    console.log("🖥️ Server Component - Manila bounds:", {
      start: startManila.toISOString().slice(0,10),
      end: endManila.toISOString().slice(0,10)
    });

    const rows = await prisma.$queryRaw<any[]>`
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

    console.log("🖥️ Server got", rows.length, "queues");

    return rows.map((q: any) => ({
      QueueID: q.QueueID,
      TicketNumber: q.TicketNumber ?? null,
      ServiceName: q.ServiceName ?? null,
      Status: q.Status ?? 'Waiting',
      CreatedDateTime: new Date(q.CreatedDateTime).toISOString(),
      CalledDateTime: q.CalledDateTime ? new Date(q.CalledDateTime).toISOString() : null,
    }));
  } catch (error) {
    console.error("Server Prisma error:", error);
    return [];
  }
}

export default async function QueuePage() {
  const queues = await getQueueData();
  const lastUpdated = new Date().toLocaleString("en-PH", { timeZone: "Asia/Manila" });

  return (
    <div className="w-full">
      <div className="mx-auto w-full max-w-7xl px-2 sm:px-4 lg:px-6 space-y-4 sm:space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-xl sm:text-2xl font-bold">Today's Queue</h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Last Updated: {lastUpdated} ({queues.length} entries)
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card shadow-sm">
          <div className="overflow-x-auto">
            <QueueTable queues={queues} />
          </div>
        </div>

        {queues.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <p className="text-lg mb-2">No queues today</p>
            <p className="text-sm">All caught up! 🎉</p>
          </div>
        )}
      </div>
    </div>
  );
}
