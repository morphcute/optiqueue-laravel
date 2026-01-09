// src/app/(admin)/call/queue/page.tsx
import { Suspense } from "react";
import { redirect } from "next/navigation";
import QueueTable, { Queue } from "components/call/queue-table";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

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
  counterid?: number,
): Promise<{ queues: Queue[]; totalPages: number; totalCount: number }> {
  try {
    const { startManila, endManila } = getManilaDayBounds();

    let serviceIds: number[] | undefined;
    if (counterid) {
      const counter = await prisma.counter.findUnique({
        where: { CountersID: counterid },
        select: {
          AssignedService: true,
          AssignedService1: true,
          AssignedService2: true,
          AssignedService3: true,
          AssignedService4: true,
        },
      });

      if (counter) {
        serviceIds = [
          counter.AssignedService,
          counter.AssignedService1,
          counter.AssignedService2,
          counter.AssignedService3,
          counter.AssignedService4,
        ].filter((sid) => typeof sid === "number" && sid > 0);
      }
    }

    const baseWhere = {
      CreatedDateTime: {
        gte: startManila,
        lte: endManila,
      },
      Missed: 0,
    };

    const whereClause =
      serviceIds && serviceIds.length > 0
        ? {
            ...baseWhere,
            OR: [
              {
                TransferredTicket: 0,
                ServiceID: { in: serviceIds },
              },
              {
                TransferredTicket: 1,
                TransferredServiceID: { in: serviceIds },
              },
            ],
          }
        : baseWhere;

    const totalCount = await prisma.queue.count({ where: whereClause });

    const totalPages = Math.max(1, Math.ceil(totalCount / ITEMS_PER_PAGE));
    const currentPage = Math.min(Math.max(page, 1), totalPages);
    const skip = (currentPage - 1) * ITEMS_PER_PAGE;

    let rows: any[];

    if (serviceIds && serviceIds.length > 0) {
      rows = await prisma.$queryRaw<any[]>`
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
          AND (
            (q."TransferredTicket" = 0 AND q."ServiceID" = ANY(${serviceIds}::int[]))
            OR
            (q."TransferredTicket" = 1 AND q."TransferredServiceID" = ANY(${serviceIds}::int[]))
          )
        ORDER BY 
          CASE WHEN q."Called" = 0 THEN 0 ELSE 1 END ASC,
          q."CreatedDateTime" ASC
        LIMIT ${ITEMS_PER_PAGE}
        OFFSET ${skip}
      `;
    } else {
      rows = await prisma.$queryRaw<any[]>`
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
          CASE WHEN q."Called" = 0 THEN 0 ELSE 1 END ASC,
          q."CreatedDateTime" ASC
        LIMIT ${ITEMS_PER_PAGE}
        OFFSET ${skip}
      `;
    }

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

async function getUserAndCounter() {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return null;
    }

    const user = await prisma.user.findFirst({
      where: { Email: session.user.email },
      select: {
        UserID: true,
        AssignedCounterID: true,
      },
    });

    if (!user || !user.AssignedCounterID) {
      return null;
    }

    return {
      usersID: user.UserID,
      counterID: user.AssignedCounterID,
    };
  } catch (error) {
    console.error("Error getting user and counter:", error);
    return null;
  }
}

function Pagination({
  currentPage,
  totalPages,
  counterid,
  userid,
}: {
  currentPage: number;
  totalPages: number;
  counterid?: number;
  userid?: number;
}) {
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  const buildUrl = (page: number) => {
    const params: string[] = [`page=${page}`];
    if (userid) params.push(`userid=${userid}`);
    if (counterid) params.push(`counterid=${counterid}`);
    return `/call/queue?${params.join('&')}`;
  };

  return (
    <div className="mt-4 flex items-center justify-between gap-3 text-xs sm:mt-6 sm:text-sm">
      <div className="text-muted-foreground">
        Page <span className="font-medium">{currentPage}</span> of{" "}
        <span className="font-medium">{totalPages}</span>
      </div>
      <div className="flex items-center gap-1.5">
        {currentPage > 1 && (
          <a
            href={buildUrl(currentPage - 1)}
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
                href={buildUrl(page)}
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
            href={buildUrl(currentPage + 1)}
            className="rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium hover:bg-accent"
          >
            Next
          </a>
        )}
      </div>
    </div>
  );
}

type QueuePageProps = {
  searchParams: Promise<{
    page?: string | string[];
    userid?: string | string[];
    counterid?: string | string[];
  }>;
};

export default async function QueuePage(props: QueuePageProps) {
  const searchParams = await props.searchParams;

  const pageParam = searchParams.page;
  const userParam = searchParams.userid;
  const counterParam = searchParams.counterid;

  const requestedPage =
    Number(Array.isArray(pageParam) ? pageParam[0] : pageParam) || 1;

  const userid = userParam
    ? Number(Array.isArray(userParam) ? userParam[0] : userParam)
    : undefined;
  const counterid = counterParam
    ? Number(Array.isArray(counterParam) ? counterParam[0] : counterParam)
    : undefined;

  // If URL already has userid & counterid -> normal render
  if (!userid || !counterid) {
    // No params -> resolve from session and REDIRECT
    const userCounterData = await getUserAndCounter();

    if (userCounterData) {
      const params = new URLSearchParams();
      params.set("page", String(requestedPage));
      params.set("userid", String(userCounterData.usersID));
      params.set("counterid", String(userCounterData.counterID));

      // This stops rendering and sends a 3xx to the browser.
      redirect(`/call/queue?${params.toString()}`);
    }

    // If lookup fails, you can either redirect to login or show global view.
    // For now, fall through and show global view (no counter filter).
  }

  const { queues, totalPages, totalCount } = await getQueueData(
    requestedPage,
    counterid,
  );
  const currentPage = Math.min(Math.max(requestedPage, 1), totalPages);

  const lastUpdated = new Date().toLocaleString("en-PH", {
    timeZone: "Asia/Manila",
  });

  return (
    <div className="w-full">
      <div className="mx-auto w-full max-w-7xl space-y-4 px-2 sm:space-y-6 sm:px-4 lg:px-6">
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
            {counterid && <span>Filtered by counter #{counterid}</span>}
          </div>
        </div>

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

        {queues.length === 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">
            <p className="mb-1 text-base font-medium">No queues today</p>
            <p>All caught up!</p>
          </div>
        ) : (
          totalPages > 1 && (
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              counterid={counterid}
              userid={userid}
            />
          )
        )}
      </div>
    </div>
  );
}