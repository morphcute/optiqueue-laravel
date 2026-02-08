// ========================================
// src/app/api/counters/[id]/queue-stats/route.ts
// ========================================
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getManilaDayBounds } from "@/utils/time";
import { format, subHours, startOfHour } from "date-fns";
import { toZonedTime } from "date-fns-tz";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const counterid = Number.parseInt(id, 10);
    const { searchParams } = new URL(req.url);
    const serviceIdParam = searchParams.get("serviceId"); // Optional service filter

    if (Number.isNaN(counterid)) {
      return NextResponse.json(
        { status: "error", message: "Invalid counter id" },
        { status: 400 },
      );
    }

    const counter = await prisma.counter.findUnique({
      where: { CountersID: counterid },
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
        totalQueue: 0,
        served: 0,
        nextTickets: [],
        throughputHistory: [],
      });
    }

    const { startOfDay, endOfDay } = getManilaDayBounds();

    // Base filter for counting totals (All Assigned Services)
    const baseWhere = {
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
    };

    const [queueGroups, servedGroups] = await Promise.all([
      prisma.queue.groupBy({
        by: ["ServiceID", "TransferredServiceID", "TransferredTicket"],
        _count: true,
        where: {
          ...baseWhere,
          Called: 0,
          Missed: 0,
          canceled_by_user: false,
        },
      }),
      prisma.queue.groupBy({
        by: ["ServiceID", "TransferredServiceID", "TransferredTicket"],
        _count: true,
        where: {
          ...baseWhere,
          Called: 1,
        },
      }),
    ]);

    const totalQueue = queueGroups.reduce((acc, row) => acc + row._count, 0);
    const served = servedGroups.reduce((acc, row) => acc + row._count, 0);

    // 🚀 NEW: Fetch upcoming tickets
    let nextTicketsWhere: any = {
      CreatedDateTime: {
        gte: startOfDay,
        lte: endOfDay,
      },
      Called: 0,
      Missed: 0,
      canceled_by_user: false,
    };

    if (serviceIdParam) {
      const targetSid = parseInt(serviceIdParam, 10);
      nextTicketsWhere.OR = [
        { TransferredTicket: 0, ServiceID: targetSid },
        { TransferredTicket: 1, TransferredServiceID: targetSid },
      ];
    } else {
      nextTicketsWhere.OR = [
        { TransferredTicket: 0, ServiceID: { in: serviceIds } },
        { TransferredTicket: 1, TransferredServiceID: { in: serviceIds } },
      ];
    }

    const nextTicketsRaw = await prisma.queue.findMany({
      where: nextTicketsWhere,
      orderBy: { CreatedDateTime: "asc" }, // FIFO
      take: 10,
      select: {
        TicketNumber: true,
        PreferredPrefix: true,
      },
    });

    const nextTickets = nextTicketsRaw.map(
      (t) => `${t.PreferredPrefix || ""}${t.TicketNumber}`
    );

    // 🚀 NEW: Throughput History (Last 5 Hours) - Based on Calls table
    // We look at the 'Call' table to see when tickets were actually called/served by this counter
    const now = new Date();
    const fiveHoursAgo = subHours(now, 5);
    
    // We get calls specifically for this counter
    const recentCalls = await prisma.call.findMany({
      where: {
        CountersID: counterid,
        CalledDateTime: {
          gte: fiveHoursAgo,
        }
      },
      select: {
        CalledDateTime: true
      }
    });

    // Group by hour (Asia/Manila)
    const historyMap = new Map<string, number>();
    
    // Initialize last 5 hours with 0
    for (let i = 4; i >= 0; i--) {
      const d = subHours(now, i);
      // Convert to Manila time for the label
      const zonedDate = toZonedTime(d, 'Asia/Manila');
      const hourLabel = format(zonedDate, 'h a'); // "9 AM"
      historyMap.set(hourLabel, 0);
    }

    // Fill with real data
    recentCalls.forEach(call => {
      const zonedDate = toZonedTime(call.CalledDateTime, 'Asia/Manila');
      const hourLabel = format(zonedDate, 'h a');
      if (historyMap.has(hourLabel)) {
        historyMap.set(hourLabel, (historyMap.get(hourLabel) || 0) + 1);
      }
    });

    const throughputHistory = Array.from(historyMap.entries()).map(([time, count]) => ({
      time,
      count
    }));

    return NextResponse.json({
      status: "success",
      totalQueue,
      served,
      nextTickets,
      throughputHistory,
    });
  } catch (error) {
    console.error("Error fetching queue stats:", error);
    return NextResponse.json(
      { status: "error", message: "Failed to fetch queue stats" },
      { status: 500 },
    );
  }
}
