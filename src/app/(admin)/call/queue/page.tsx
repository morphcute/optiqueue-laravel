// src/app/(admin)/call/queue/page.tsx
import QueueTable, { Queue } from "components/call/queue-table";
import { prisma } from "@/lib/prisma";
import { Suspense } from "react";

// Number of items per page
const ITEMS_PER_PAGE = 20;

function getManilaDayBounds() {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric", 
    month: "2-digit", 
    day: "2-digit",
  });
  const [{ value: year }, , { value: month }, , { value: day }] = formatter.formatToParts(now);
  
  // ✅ These convert Manila midnight to UTC timestamps
  return {
    startManila: new Date(`${year}-${month}-${day}T00:00:00+08:00`),
    endManila: new Date(`${year}-${month}-${day}T23:59:59.999+08:00`)
  };
}

async function getQueueData(page: number = 1): Promise<{ queues: Queue[], totalPages: number, totalCount: number }> {
  try {
    const { startManila, endManila } = getManilaDayBounds();
    
    console.log("🖥️ Server Component - Querying Manila day:", {
      manilaDate: new Date().toLocaleDateString("en-PH", { timeZone: "Asia/Manila" }),
      utcStart: startManila.toISOString(),
      utcEnd: endManila.toISOString()
    });

    // Get total count for pagination
    const totalCount = await prisma.queue.count({
      where: {
        CreatedDateTime: {
          gte: startManila,
          lte: endManila
        },
        Missed: 0
      }
    });

    const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);
    const skip = (page - 1) * ITEMS_PER_PAGE;

    // Get paginated data
    const rows = await prisma.$queryRaw<any[]>`
      SELECT 
        q."QueueID", 
        q."TicketNumber", 
        s."Name" AS "ServiceName",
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
      LIMIT ${ITEMS_PER_PAGE}
      OFFSET ${skip}
    `;

    console.log(`🖥️ Server got ${rows.length} of ${totalCount} queues (page ${page}/${totalPages})`);

    const queues = rows.map((q: any) => ({
      QueueID: q.QueueID,
      TicketNumber: q.TicketNumber ?? null,
      ServiceName: q.ServiceName ?? null,
      Status: q.Status ?? 'Waiting',
      CreatedDateTime: new Date(q.CreatedDateTime).toISOString(),
      CalledDateTime: q.CalledDateTime ? new Date(q.CalledDateTime).toISOString() : null,
    }));

    return { queues, totalPages, totalCount };
  } catch (error) {
    console.error("Server Prisma error:", error);
    return { queues: [], totalPages: 0, totalCount: 0 };
  }
}

// Pagination component
function Pagination({ currentPage, totalPages }: { currentPage: number; totalPages: number }) {
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
  
  return (
    <div className="flex items-center justify-center gap-2 mt-6">
      {currentPage > 1 && (
        <a
          href={`/call/queue?page=${currentPage - 1}`}
          className="px-3 py-2 rounded-lg border border-border bg-card hover:bg-accent text-sm font-medium"
        >
          Previous
        </a>
      )}
      
      <div className="flex gap-1">
        {pages.map(page => {
          // Show first, last, current, and adjacent pages
          const showPage = 
            page === 1 || 
            page === totalPages || 
            Math.abs(page - currentPage) <= 1;
          
          const showEllipsis = 
            (page === 2 && currentPage > 3) ||
            (page === totalPages - 1 && currentPage < totalPages - 2);

          if (showEllipsis) {
            return <span key={page} className="px-2 py-2 text-muted-foreground">...</span>;
          }

          if (!showPage && page !== 2 && page !== totalPages - 1) {
            return null;
          }

          return (
            <a
              key={page}
              href={`/call/queue?page=${page}`}
              className={`px-3 py-2 rounded-lg text-sm font-medium ${
                page === currentPage
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border bg-card hover:bg-accent'
              }`}
            >
              {page}
            </a>
          );
        })}
      </div>

      {currentPage < totalPages && (
        <a
          href={`/call/queue?page=${currentPage + 1}`}
          className="px-3 py-2 rounded-lg border border-border bg-card hover:bg-accent text-sm font-medium"
        >
          Next
        </a>
      )}
    </div>
  );
}

export default async function QueuePage({
  searchParams,
}: {
  searchParams: { page?: string };
}) {
  const currentPage = Number(searchParams.page) || 1;
  const { queues, totalPages, totalCount } = await getQueueData(currentPage);
  const lastUpdated = new Date().toLocaleString("en-PH", { timeZone: "Asia/Manila" });

  return (
    <div className="w-full">
      <div className="mx-auto w-full max-w-7xl px-2 sm:px-4 lg:px-6 space-y-4 sm:space-y-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-xl sm:text-2xl font-bold">Today's Queue</h1>
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-xs sm:text-sm text-muted-foreground">
            <span>Last Updated: {lastUpdated}</span>
            <span className="hidden sm:inline">•</span>
            <span>{totalCount} total entries</span>
            {totalPages > 1 && (
              <>
                <span className="hidden sm:inline">•</span>
                <span>Page {currentPage} of {totalPages}</span>
              </>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card shadow-sm">
          <div className="overflow-x-auto">
            <Suspense fallback={<div className="p-8 text-center">Loading...</div>}>
              <QueueTable queues={queues} />
            </Suspense>
          </div>
        </div>

        {queues.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <p className="text-lg mb-2">No queues today</p>
            <p className="text-sm">All caught up! 🎉</p>
          </div>
        ) : (
          totalPages > 1 && <Pagination currentPage={currentPage} totalPages={totalPages} />
        )}
      </div>
    </div>
  );
}
