// src/app/(admin)/call/queue/page.tsx
import { Suspense } from "react";
import { redirect } from "next/navigation";
import QueueTable from "components/call/queue-table";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

const ITEMS_PER_PAGE = 20;

// ✅ Add type for service groups
type ServiceGroup = {
  serviceId: number;
  serviceName: string;
  queues: any[];
  waitingCount: number;
  calledCount: number;
};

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

async function getQueueData(page: number, counterid?: number) {
  try {
    const { cookies } = await import('next/headers');
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();
    
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const params = new URLSearchParams({
      page: String(page),
      ...(counterid && { counterid: String(counterid) }),
    });

    const url = `${baseUrl}/api/queue/queue-status?${params}`;
    
    const response = await fetch(url, {
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': cookieHeader,
      },
    });

    if (!response.ok) {
      return {
        queues: [],
        serviceGroups: [],
        pagination: {
          currentPage: page,
          totalPages: 1,
          totalCount: 0,
          itemsPerPage: 20,
        },
        filters: { counterid },
      };
    }

    const result = await response.json();
    
    if (result.status !== "success") {
      return {
        queues: [],
        serviceGroups: [],
        pagination: {
          currentPage: page,
          totalPages: 1,
          totalCount: 0,
          itemsPerPage: 20,
        },
        filters: { counterid },
      };
    }

    return {
      queues: result.queues || [],
      serviceGroups: result.serviceGroups || [], // ✅ Include service groups
      pagination: result.pagination || {
        currentPage: page,
        totalPages: 1,
        totalCount: 0,
        itemsPerPage: 20,
      },
      filters: { counterid },
    };
  } catch (error) {
    console.error("Error fetching queue data:", error);
    return {
      queues: [],
      serviceGroups: [],
      pagination: {
        currentPage: page,
        totalPages: 1,
        totalCount: 0,
        itemsPerPage: 20,
      },
      filters: { counterid },
    };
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
                <span key={page} className="px-2 py-1 text-muted-foreground">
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

  if (!userid || !counterid) {
    const userCounterData = await getUserAndCounter();

    if (userCounterData) {
      const params = new URLSearchParams();
      params.set("page", String(requestedPage));
      params.set("userid", String(userCounterData.usersID));
      params.set("counterid", String(userCounterData.counterID));

      redirect(`/call/queue?${params.toString()}`);
    }
  }

  const data = await getQueueData(requestedPage, counterid);
  const { queues, serviceGroups, pagination } = data;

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
              Waiting tickets are shown first, then called tickets in time order.
            </p>
          </div>
          <div className="flex flex-col gap-0.5 text-xs text-muted-foreground sm:items-end sm:text-[13px]">
            <span>Last updated: {lastUpdated}</span>
            <span>{pagination.totalCount} entries today</span>
            {counterid && <span>Filtered by counter #{counterid}</span>}
          </div>
        </div>

        {/* ✅ Render service groups */}
        {serviceGroups.length > 0 ? (
          <div className="space-y-6">
            {serviceGroups.map((group: ServiceGroup) => (
              <div key={group.serviceId} className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
                <div className="border-b border-border bg-muted/40 px-4 py-2.5 text-xs sm:px-6">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">{group.serviceName}</span>
                    <div className="flex gap-3 text-xs text-muted-foreground">
                      <span>Waiting: <span className="font-medium text-orange-600">{group.waitingCount}</span></span>
                      <span>Called: <span className="font-medium text-green-600">{group.calledCount}</span></span>
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <Suspense
                    fallback={
                      <div className="p-8 text-center text-sm text-muted-foreground">
                        Loading queue…
                      </div>
                    }
                  >
                    <QueueTable queues={group.queues} />
                  </Suspense>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-10 text-center text-sm text-muted-foreground">
            <p className="mb-1 text-base font-medium">No queues today</p>
            <p>All caught up!</p>
          </div>
        )}

        {pagination.totalPages > 1 && (
          <Pagination
            currentPage={pagination.currentPage}
            totalPages={pagination.totalPages}
            counterid={counterid}
            userid={userid}
          />
        )}
      </div>
    </div>
  );
}
