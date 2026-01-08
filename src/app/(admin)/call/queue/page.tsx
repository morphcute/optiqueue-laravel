// src/app/(admin)/call/queue/page.tsx
import { Suspense } from "react";
import QueueTable, { Queue } from "components/call/queue-table";
import { prisma } from "@/lib/prisma";

const ITEMS_PER_PAGE = 20;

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

  return {
    startManila: new Date(`${year}-${month}-${day}T00:00:00+08:00`),
    endManila: new Date(`${year}-${month}-${day}T23:59:59.999+08:00`),
  };
}

async function getQueueData(
  page: number = 1,
): Promise<{ queues: Queue[]; totalPages: number; totalCount: number }> {
  try {
    const { startManila, endManila } = getManilaDayBounds();

    const totalCount = await prisma.queue.count({
      where: {
        CreatedDateTime: {
          gte: startManila,
          lte: endManila,
        },
        Missed: 0,
      },
    });

    const totalPages = Math.max(1, Math.ceil(totalCount / ITEMS_PER_PAGE));
    const currentPage = Math.min(Math.max(page, 1), totalPages);
    const skip = (currentPage - 1) * ITEMS_PER_PAGE;

    const rows = await prisma.$queryRaw<any[]>`
      SELECT 
        q."QueueID",
        q."TicketNumber",
        q."PreferredPrefix",
        q."ServiceID",
        q."TransferredTicket",
        q."TransferredServiceID",
        s."Name"  AS "OriginalServiceName",
        ts."Name" AS "TransferredServiceName",
        q."Called",
        q."Missed",
        q."CreatedDateTime",
        c."CalledDateTime"
      FROM "queues" q
      LEFT JOIN "calls"    c  ON q."QueueID" = c."QueueID"
      JOIN       "services" s  ON q."ServiceID" = s."ServiceID"
      LEFT JOIN  "services" ts ON q."TransferredServiceID" = ts."ServiceID"
      WHERE q."CreatedDateTime" >= ${startManila} 
        AND q."CreatedDateTime" <= ${endManila}
        AND q."Missed" = 0
      ORDER BY 
        CASE 
          WHEN q."Called" = 0 THEN 0
          ELSE 1
        END ASC,
        q."CreatedDateTime" ASC
      LIMIT ${ITEMS_PER_PAGE}
      OFFSET ${skip}
    `;

    const queues: Queue[] = rows.map((q: any) => {
      const fullTicket =
        (q.PreferredPrefix ?? "") + String(q.TicketNumber ?? "");

      const effectiveServiceName =
        q.TransferredTicket === 1 && q.TransferredServiceName
          ? q.TransferredServiceName
          : q.OriginalServiceName;

      const status =
        q.Called === 1 ? "Called" : q.Missed === 1 ? "Missed" : "Waiting";

      return {
        QueueID: q.QueueID,
        TicketNumber: fullTicket || null,
        ServiceName: effectiveServiceName ?? null,
        Status: status,
        CreatedDateTime: new Date(q.CreatedDateTime).toISOString(),
        CalledDateTime: q.CalledDateTime
          ? new Date(q.CalledDateTime).toISOString()
          : null,
      };
    });

    return { queues, totalPages, totalCount };
  } catch (error) {
    console.error("Server Prisma error:", error);
    return { queues: [], totalPages: 1, totalCount: 0 };
  }
}

function Pagination({
  currentPage,
  totalPages,
}: {
  currentPage: number;
  totalPages: number;
}) {
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <div className="mt-4 flex items-center justify-between gap-3 text-xs sm:mt-6 sm:text-sm">
      <div className="text-muted-foreground">
        Page <span className="font-medium">{currentPage}</span> of{" "}
        <span className="font-medium">{totalPages}</span>
      </div>
      <div className="flex items-center gap-1.5">
        {currentPage > 1 && (
          <a
            href={`/call/queue?page=${currentPage - 1}`}
            className="rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium hover:bg-accent"
          >
            Previous
          </a>
        )}

        <div className="hidden items-center gap-1 sm:flex">
          {pages.map((page) => {
            const showPage =
              page === 1 ||
              page === totalPages ||
              Math.abs(page - currentPage) <= 1;

            const showEllipsis =
              (page === 2 && currentPage > 3) ||
              (page === totalPages - 1 && currentPage < totalPages - 2);

            if (showEllipsis) {
              return (
                <span
                  key={page}
                  className="px-2 py-1 text-muted-foreground"
                >
                  …
                </span>
              );
            }

            if (!showPage && page !== 2 && page !== totalPages - 1) {
              return null;
            }

            const isActive = page === currentPage;

            return (
              <a
                key={page}
                href={`/call/queue?page=${page}`}
                className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "border border-border bg-card hover:bg-accent"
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
            className="rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium hover:bg-accent"
          >
            Next
          </a>
        )}
      </div>
    </div>
  );
}

export default async function QueuePage({
  searchParams,
}: {
  searchParams?: { page?: string };
}) {
  const pageParam = searchParams?.page;
  const requestedPage =
    Number(Array.isArray(pageParam) ? pageParam[0] : pageParam) || 1;

  const { queues, totalPages, totalCount } = await getQueueData(requestedPage);
  const currentPage = Math.min(Math.max(requestedPage, 1), totalPages);

  const lastUpdated = new Date().toLocaleString("en-PH", {
    timeZone: "Asia/Manila",
  });

  return (
    <div className="w-full">
      <div className="mx-auto w-full max-w-7xl space-y-4 px-2 sm:space-y-6 sm:px-4 lg:px-6">
        {/* Header */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-lg font-semibold sm:text-2xl">
              Today&apos;s Queue
            </h1>
            <p className="text-xs text-muted-foreground sm:text-sm">
              Waiting tickets are shown first, then called tickets in time
              order.
            </p>
          </div>
          <div className="flex flex-col gap-0.5 text-xs text-muted-foreground sm:items-end sm:text-[13px]">
            <span>Last updated: {lastUpdated}</span>
            <span>{totalCount} entries today</span>
          </div>
        </div>

        {/* Table card */}
        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          <div className="border-b border-border bg-muted/40 px-4 py-2.5 text-xs text-muted-foreground sm:px-6">
            <span className="font-medium">Queue overview</span>
            <span className="ml-2 hidden sm:inline">
              • Page {currentPage} of {totalPages}
            </span>
          </div>

          <div className="overflow-x-auto">
            <Suspense
              fallback={
                <div className="p-8 text-center text-sm text-muted-foreground">
                  Loading queue…
                </div>
              }
            >
              <QueueTable queues={queues} />
            </Suspense>
          </div>
        </div>

        {/* Empty / pagination */}
        {queues.length === 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">
            <p className="mb-1 text-base font-medium">No queues today</p>
            <p>All caught up!</p>
          </div>
        ) : (
          totalPages > 1 && (
            <Pagination currentPage={currentPage} totalPages={totalPages} />
          )
        )}
      </div>
    </div>
  );
}
