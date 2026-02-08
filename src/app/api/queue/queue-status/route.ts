// app/api/queue/queue-status/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { getManilaDayBounds } from "@/utils/time";

export const dynamic = "force-dynamic";

const ITEMS_PER_PAGE = 20;

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json(
        { status: "error", message: "Unauthorized" },
        { status: 401 },
      );
    }

    const searchParams = req.nextUrl.searchParams;
    const page = parseInt(searchParams.get("page") || "1");
    const requestedCounterId = searchParams.get("counterid") 
      ? parseInt(searchParams.get("counterid")!) 
      : undefined;

    const user = await prisma.user.findFirst({
      where: { Email: session.user.email },
      select: {
        UserID: true,
        AssignedCounterID: true,
      },
    });

    if (!user || !user.AssignedCounterID) {
      return NextResponse.json(
        { status: "error", message: "User or counter not configured" },
        { status: 400 },
      );
    }

    const usersID = user.UserID;
    const counterid = requestedCounterId || user.AssignedCounterID;

    const counter = await prisma.counter.findUnique({
      where: { CountersID: counterid },
      select: {
        CountersID: true,
        AssignedService: true,
        AssignedService1: true,
        AssignedService2: true,
        AssignedService3: true,
        AssignedService4: true,
      },
    });

    if (!counter) {
      return NextResponse.json(
        { status: "error", message: "Counter not found" },
        { status: 404 },
      );
    }

    const serviceIds = [
      counter.AssignedService,
      counter.AssignedService1,
      counter.AssignedService2,
      counter.AssignedService3,
      counter.AssignedService4,
    ].filter((sid) => typeof sid === "number" && sid > 0);

    if (serviceIds.length === 0) {
      return NextResponse.json({
        status: "success",
        usersID,
        counterID: counterid,
        totalQueue: 0,
        served: 0,
        avgTimeMinutes: 0,
        serviceGroups: [],
        pagination: {
          currentPage: 1,
          totalPages: 1,
          itemsPerPage: ITEMS_PER_PAGE,
        },
      });
    }

    const { startOfDay, endOfDay } = getManilaDayBounds();

    const [queueGroups, servedGroups, servedCalls] = await Promise.all([
      prisma.queue.groupBy({
        by: ["ServiceID", "TransferredServiceID", "TransferredTicket"],
        _count: true,
        where: {
          Called: 0,
          Missed: 0,
          canceled_by_user: false,
          CreatedDateTime: {
            gte: startOfDay,
            lte: endOfDay,
          },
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
        },
      }),
      prisma.queue.groupBy({
        by: ["ServiceID", "TransferredServiceID", "TransferredTicket"],
        _count: true,
        where: {
          Called: 1,
          CreatedDateTime: {
            gte: startOfDay,
            lte: endOfDay,
          },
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
        },
      }),
      prisma.call.findMany({
        where: {
          CountersID: counterid,
          CalledDateTime: {
            gte: startOfDay,
            lte: endOfDay,
          },
          queue: {
            Called: 1,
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
          },
        },
        select: {
          CalledDateTime: true,
          queue: {
            select: {
              CreatedDateTime: true,
            },
          },
        },
      }),
    ]);

    const totalQueue = queueGroups.reduce((acc, row) => acc + row._count, 0);
    const served = servedGroups.reduce((acc, row) => acc + row._count, 0);

    let avgTimeMinutes = 0;
    if (servedCalls.length > 0) {
      const totalSeconds = servedCalls.reduce((acc, call) => {
        const created = call.queue.CreatedDateTime.getTime();
        const called = call.CalledDateTime.getTime();
        const diffSeconds = (called - created) / 1000;
        return acc + Math.max(diffSeconds, 0);
      }, 0);
      avgTimeMinutes = totalSeconds / servedCalls.length / 60;
    }

    // ✅ Get all services with their counts
    const serviceMetadata = await prisma.$queryRaw<
      Array<{
        serviceId: number;
        serviceName: string;
        totalCount: number;
        waitingCount: number;
        calledCount: number;
      }>
    >`
      SELECT 
        COALESCE(NULLIF(q."TransferredServiceID", 0), q."ServiceID") as "serviceId",
        s."Name" as "serviceName",
        COUNT(*)::int as "totalCount",
        COUNT(CASE WHEN q."Called" = 0 THEN 1 END)::int as "waitingCount",
        COUNT(CASE WHEN q."Called" = 1 THEN 1 END)::int as "calledCount"
      FROM "queues" q
      JOIN "services" s ON COALESCE(NULLIF(q."TransferredServiceID", 0), q."ServiceID") = s."ServiceID"
      WHERE q."CreatedDateTime" >= ${startOfDay}
        AND q."CreatedDateTime" <= ${endOfDay}
        AND q."Missed" = 0
        AND (q."canceled_by_user" = false OR q."canceled_by_user" IS NULL)
        AND COALESCE(NULLIF(q."TransferredServiceID", 0), q."ServiceID") = ANY(${serviceIds}::int[])
      GROUP BY "serviceId", "serviceName"
      ORDER BY "serviceName"
    `;

    // ✅ Fetch ALL queues
    const rows = await prisma.$queryRaw<any[]>`
      SELECT 
        q."QueueID",
        q."TicketNumber",
        q."PreferredPrefix",
        q."ServiceID",
        q."TransferredTicket",
        q."TransferredServiceID",
        s."Name" AS "OriginalServiceName",
        ts."Name" AS "TransferredServiceName",
        q."Called",
        q."Missed",
        q."CreatedDateTime",
        MAX(c."CalledDateTime") AS "CalledDateTime"
      FROM "queues" q
      LEFT JOIN "calls" c ON q."QueueID" = c."QueueID"
      JOIN "services" s ON q."ServiceID" = s."ServiceID"
      LEFT JOIN "services" ts ON q."TransferredServiceID" = ts."ServiceID"
      WHERE q."CreatedDateTime" >= ${startOfDay} 
        AND q."CreatedDateTime" <= ${endOfDay}
        AND q."Missed" = 0
        AND (q."canceled_by_user" = false OR q."canceled_by_user" IS NULL)
        AND (
          (q."TransferredTicket" = 0 AND q."ServiceID" = ANY(${serviceIds}::int[]))
          OR
          (q."TransferredTicket" = 1 AND q."TransferredServiceID" = ANY(${serviceIds}::int[]))
        )
      GROUP BY 
        q."QueueID",
        q."TicketNumber",
        q."PreferredPrefix",
        q."ServiceID",
        q."TransferredTicket",
        q."TransferredServiceID",
        s."Name",
        ts."Name",
        q."Called",
        q."Missed",
        q."CreatedDateTime"
      ORDER BY 
        COALESCE(NULLIF(q."TransferredServiceID", 0), q."ServiceID") ASC,
        CASE WHEN q."Called" = 0 THEN 0 ELSE 1 END ASC,
        q."CreatedDateTime" ASC
    `;

    // ✅ Group queues by service
    const serviceGroupsMap = new Map<
      number,
      {
        serviceId: number;
        serviceName: string;
        queues: any[];
        totalCount: number;
        waitingCount: number;
        calledCount: number;
      }
    >();

    // Initialize all services from metadata
    serviceMetadata.forEach((meta) => {
      serviceGroupsMap.set(meta.serviceId, {
        serviceId: meta.serviceId,
        serviceName: meta.serviceName,
        queues: [],
        totalCount: meta.totalCount,
        waitingCount: meta.waitingCount,
        calledCount: meta.calledCount,
      });
    });

    // Distribute queues to their services
    rows.forEach((q: any) => {
      const effectiveServiceID =
        q.TransferredTicket === 1 ? q.TransferredServiceID : q.ServiceID;
      const group = serviceGroupsMap.get(effectiveServiceID);
      if (group) {
        group.queues.push(q);
      }
    });

    // ✅ Apply pagination per service
    const skip = (page - 1) * ITEMS_PER_PAGE;
    const serviceGroups = Array.from(serviceGroupsMap.values()).map((group) => {
      const totalPages = Math.max(1, Math.ceil(group.totalCount / ITEMS_PER_PAGE));
      const currentPage = Math.min(Math.max(page, 1), totalPages);
      const paginatedQueues = group.queues.slice(skip, skip + ITEMS_PER_PAGE);

      return {
        serviceId: group.serviceId,
        serviceName: group.serviceName,
        totalCount: group.totalCount,
        waitingCount: group.waitingCount,
        calledCount: group.calledCount,
        totalPages, // ✅ Per-service total pages
        currentPage, // ✅ Per-service current page
        queues: paginatedQueues.map((q: any) => {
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
            ServiceID:
              q.TransferredTicket === 1 ? q.TransferredServiceID : q.ServiceID,
            Status: status,
            CreatedDateTime: new Date(q.CreatedDateTime).toISOString(),
            CalledDateTime: q.CalledDateTime
              ? new Date(q.CalledDateTime).toISOString()
              : null,
          };
        }),
      };
    });

    // ✅ Global pagination (for info only)
    const totalCount = serviceMetadata.reduce(
      (acc, meta) => acc + meta.totalCount,
      0
    );
    const currentPage = Math.min(Math.max(page, 1), 999); // No global page limit

    return NextResponse.json({
      status: "success",
      usersID,
      counterID: counterid,
      totalQueue,
      served,
      avgTimeMinutes,
      serviceGroups,
      pagination: {
        currentPage,
        totalCount,
        itemsPerPage: ITEMS_PER_PAGE,
      },
    });
  } catch (error) {
    console.error("Error in queue-status:", error);
    return NextResponse.json(
      { status: "error", message: "Failed to fetch queue status" },
      { status: 500 },
    );
  }
}
