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
        queues: [],
        serviceGroups: [],
        pagination: {
          currentPage: 1,
          totalPages: 1,
          totalCount: 0,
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

    const totalCount = await prisma.queue.count({
      where: {
        CreatedDateTime: {
          gte: startOfDay,
          lte: endOfDay,
        },
        Missed: 0,
        canceled_by_user: false,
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
      WHERE q."CreatedDateTime" >= ${startOfDay} 
        AND q."CreatedDateTime" <= ${endOfDay}
        AND q."Missed" = 0
        AND (q."canceled_by_user" = false OR q."canceled_by_user" IS NULL)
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

    // ✅ Transform and include ServiceID
    const queues = rows.map((q: any) => {
      const fullTicket = (q.PreferredPrefix ?? "") + String(q.TicketNumber ?? "");
      const effectiveServiceName =
        q.TransferredTicket === 1 && q.TransferredServiceName
          ? q.TransferredServiceName
          : q.OriginalServiceName;
      const effectiveServiceID =
        q.TransferredTicket === 1 ? q.TransferredServiceID : q.ServiceID;
      const status = q.Called === 1 ? "Called" : q.Missed === 1 ? "Missed" : "Waiting";

      return {
        QueueID: q.QueueID,
        TicketNumber: fullTicket || null,
        ServiceName: effectiveServiceName ?? null,
        ServiceID: effectiveServiceID,
        Status: status,
        CreatedDateTime: new Date(q.CreatedDateTime).toISOString(),
        CalledDateTime: q.CalledDateTime
          ? new Date(q.CalledDateTime).toISOString()
          : null,
      };
    });

    // ✅ Group queues by service
    const serviceGroupsMap = new Map<number, {
      serviceId: number;
      serviceName: string;
      queues: typeof queues;
      waitingCount: number;
      calledCount: number;
    }>();

    queues.forEach((queue) => {
      const key = queue.ServiceID;
      if (!serviceGroupsMap.has(key)) {
        serviceGroupsMap.set(key, {
          serviceId: key,
          serviceName: queue.ServiceName || "Unknown Service",
          queues: [],
          waitingCount: 0,
          calledCount: 0,
        });
      }
      const group = serviceGroupsMap.get(key)!;
      group.queues.push(queue);
      if (queue.Status === "Waiting") {
        group.waitingCount++;
      } else if (queue.Status === "Called") {
        group.calledCount++;
      }
    });

    const serviceGroups = Array.from(serviceGroupsMap.values());

    return NextResponse.json({
      status: "success",
      usersID,
      counterID: counterid,
      totalQueue,
      served,
      avgTimeMinutes,
      queues,
      serviceGroups, // ✅ New grouped data
      pagination: {
        currentPage,
        totalPages,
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
