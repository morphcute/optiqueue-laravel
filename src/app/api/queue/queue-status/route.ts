// app/api/queue/queue-status/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export const dynamic = "force-dynamic";

function getTodayBounds() {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfDay = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
  );
  return { startOfDay, endOfDay };
}

export async function GET(_req: NextRequest) {
  try {
    // 1) Get session user
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json(
        { status: "error", message: "Unauthorized" },
        { status: 401 },
      );
    }

    // 2) Load User with AssignedCounterID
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
    const counterid = user.AssignedCounterID;

    // 3) Load counter + assigned services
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
      });
    }

    const { startOfDay, endOfDay } = getTodayBounds();

    // 4) Compute totalQueue, served and avg time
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
            lt: endOfDay,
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
            lt: endOfDay,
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
            lt: endOfDay,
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

    return NextResponse.json({
      status: "success",
      usersID,
      counterID: counterid,
      totalQueue,
      served,
      avgTimeMinutes,
    });
  } catch (error) {
    console.error("Error in queue-status:", error);
    return NextResponse.json(
      { status: "error", message: "Failed to fetch queue status" },
      { status: 500 },
    );
  }
}
