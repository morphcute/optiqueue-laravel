// src/app/(admin)/call/queue/page.tsx
import { Suspense } from "react";
import { redirect } from "next/navigation";
import QueueTable from "components/call/queue-table";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

const ITEMS_PER_PAGE = 20;

type ServiceGroup = {
  serviceId: number;
  serviceName: string;
  queues: any[];
  totalCount: number;
  waitingCount: number;
  calledCount: number;
  totalPages: number;
  currentPage: number;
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
    const { cookies } = await import("next/headers");
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const baseUrl =
      process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const params = new URLSearchParams({
      page: String(page),
      ...(counterid && { counterid: String(counterid) }),
    });

    const url = `${baseUrl}/api/queue/queue-status?${params}`;

    console.log("Fetching queue data from:", url);

    const response = await fetch(url, {
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
    });

    if (!response.ok) {
      console.error("API fetch failed:", response.status, response.statusText);
      const errorText = await response.text();
      console.error("Error response:", errorText);
      return {
        serviceGroups: [],
        pagination: {
          currentPage: page,
          totalCount: 0,
          itemsPerPage: ITEMS_PER_PAGE,
        },
        filters: { counterid },
      };
    }

    const result = await response.json();
    console.log("API result:", result);

    if (result.status !== "success") {
      console.error("API returned error:", result.message);
      return {
        serviceGroups: [],
        pagination: {
          currentPage: page,
          totalCount: 0,
          itemsPerPage: ITEMS_PER_PAGE,
        },
        filters: { counterid },
      };
    }

    return {
      serviceGroups: result.serviceGroups || [],
      pagination: result.pagination || {
        currentPage: page,
        totalCount: 0,
        itemsPerPage: ITEMS_PER_PAGE,
      },
      filters: { counterid },
    };
  } catch (error) {
    console.error("Error fetching queue data:", error);
    return {
      serviceGroups: [],
      pagination: {
        currentPage: page,
        totalCount: 0,
        itemsPerPage: ITEMS_PER_PAGE,
      },
      filters: { counterid },
    };
  }
}

function ServicePagination({
  serviceId,
  currentPage,
  totalPages,
  counterid,
  userid,
}: {
  serviceId: number;
  currentPage: number;
  totalPages: number;
  counterid?: number;
  userid?: number;
}) {
  if (totalPages <= 1) {
    return null;
  }

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  const buildUrl = (page: number) => {
    const params: string[] = [`page=${page}`];
    if (userid) params.push(`userid=${userid}`);
    if (counterid) params.push(`counterid=${counterid}`);
    return `/call/queue?${params.join("&")}`;
  };

  return (
    <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3 text-xs">
      <div className="text-muted-foreground">
        Page <span className="font-medium">{currentPage}</span> of{" "}
        <span className="font-medium">{totalPages}</span>
      </div>
      <div className="flex items-center gap-1">
        {currentPage > 1 && (
          <a
            href={buildUrl(currentPage - 1)}
            className="rounded-md border border-border bg-card px-2 py-1 text-xs font-medium hover:bg-accent"
          >
            Prev
          </a>
        )}

        <div className="hidden items-center gap-0.5 sm:flex">
          {pages.map((p) => {
            const showPage =
              p === 1 ||
              p === totalPages ||
              Math.abs(p - currentPage) <= 1;

            const showEllipsis =
              (p === 2 && currentPage > 3) ||
              (p === totalPages - 1 && currentPage < totalPages - 2);

            if (showEllipsis) {
              return (
                <span key={p} className="px-1 py-0.5 text-muted-foreground">
                  …
                </span>
              );
            }

            if (!showPage && p !== 2 && p !== totalPages - 1) {
              return null;
            }

            const isActive = p === currentPage;

            return (
              <a
                key={p}
                href={buildUrl(p)}
                className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "border border-border bg-card hover:bg-accent"
                }`}
              >
                {p}
              </a>
            );
          })}
        </div>

        {currentPage < totalPages && (
          <a
            href={buildUrl(currentPage + 1)}
            className="rounded-md border border-border bg-card px-2 py-1 text-xs font-medium hover:bg-accent"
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
  const { serviceGroups, pagination } = data;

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
              Waiting tickets are shown first, then called tickets in time order.
            </p>
          </div>
          <div className="flex flex-col gap-0.5 text-xs text-muted-foreground sm:items-end sm:text-[13px]">
            <span>Last updated: {lastUpdated}</span>
            <span>{pagination.totalCount} entries today</span>
            {counterid && <span>Counter #{counterid}</span>}
          </div>
        </div>

        {/* Service Groups */}
        {serviceGroups.length > 0 ? (
          <div className="space-y-6">
            {serviceGroups.map((group: ServiceGroup) => (
              <div
                key={group.serviceId}
                className="overflow-hidden rounded-xl border border-border bg-card shadow-sm"
              >
                {/* Service Header */}
                <div className="border-b border-border bg-muted/40 px-4 py-3 sm:px-6">
                  <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                      <h2 className="font-semibold text-sm sm:text-base">
                        {group.serviceName}
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Total: {group.totalCount} •{" "}
                        <span className="text-orange-600">
                          {group.waitingCount} waiting
                        </span>{" "}
                        •{" "}
                        <span className="text-green-600">
                          {group.calledCount} called
                        </span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Queue Table */}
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

                {/* Service-level Pagination */}
                {group.totalPages > 1 && (
                  <div className="px-4 py-3 sm:px-6">
                    <ServicePagination
                      serviceId={group.serviceId}
                      currentPage={group.currentPage}
                      totalPages={group.totalPages}
                      counterid={counterid}
                      userid={userid}
                    />
                  </div>
                )}

                {/* Empty State for Service */}
                {group.queues.length === 0 && (
                  <div className="py-6 text-center text-sm text-muted-foreground">
                    No tickets for this service
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          /* Global Empty State */
          <div className="rounded-xl border border-border bg-card p-8 text-center">
            <p className="mb-1 text-base font-medium text-muted-foreground">
              No queues today
            </p>
            <p className="text-sm text-muted-foreground">All caught up!</p>
          </div>
        )}
      </div>
    </div>
  );
}
