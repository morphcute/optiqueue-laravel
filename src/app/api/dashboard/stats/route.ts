// src/app/api/dashboard/stats/route.ts
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

// reuse the same Manila day helper as in /api/queue
function getManilaDayBounds() {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "numeric",
  });

  const [{ value: year }, , { value: month }, , { value: day }] =
    formatter.formatToParts(now);

  const startManila = new Date(`${year}-${month}-${day}T00:00:00+08:00`);
  const endManila = new Date(`${year}-${month}-${day}T23:59:59.999+08:00`);

  return { startManila, endManila };
}

export async function GET() {
  // TODO: replace with real logged-in user id from session/auth
  const userId = 1;

  try {
    const { startManila, endManila } = getManilaDayBounds();

    // 1) Get user to know which counter they are assigned to
    const user = await prisma.user.findUnique({
      where: { UserID: userId },
      select: {
        UserID: true,
        AssignedCounterID: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 400 }
      );
    }

    // 2) Get that counter to know which service it is bound to
    const counter = await prisma.counter.findUnique({
      where: { CountersID: user.AssignedCounterID },
      select: {
        CountersID: true,
        AssignedService: true, // ServiceID
      },
    });

    if (!counter) {
      return NextResponse.json(
        { error: "Assigned counter not found" },
        { status: 400 }
      );
    }

    // 3) Get the base service and its department
    const baseService = await prisma.service.findUnique({
      where: { ServiceID: counter.AssignedService },
      select: {
        ServiceID: true,
        departmentId: true,
      },
    });

    if (!baseService) {
      return NextResponse.json(
        { error: "Service for assigned counter not found" },
        { status: 400 }
      );
    }

    const departmentId = baseService.departmentId;

    // 4) Get all services in that department
    const services = await prisma.service.findMany({
      where: { departmentId },
      select: { ServiceID: true },
    });

    const serviceIds = services.map((s: { ServiceID: number }) => s.ServiceID);

    if (serviceIds.length === 0) {
      return NextResponse.json({
        todayQueued: 0,
        todayMissed: 0,
        todayServed: 0,
        totalServed: 0,
        activeQueue: 0,
        asOf: new Date().toISOString(),
      });
    }

    // 5) Stats for all queues in those services (department-scoped)
    // Use the SAME Manila day bounds as /api/queue

    // Total created today (by CreatedDateTime in Manila window)
    const [queued] = await prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(*) as count 
      FROM queues 
      WHERE ServiceID IN (${serviceIds.join(",")}) 
        AND CreatedDateTime >= ${startManila}
        AND CreatedDateTime <= ${endManila}
    `;

    // Missed today (CreatedDateTime in Manila window)
    const [missed] = await prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(*) as count 
      FROM queues 
      WHERE ServiceID IN (${serviceIds.join(",")}) 
        AND Missed = 1 
        AND CreatedDateTime >= ${startManila}
        AND CreatedDateTime <= ${endManila}
    `;

    // ✅ Served today = distinct queues called today (CalledDateTime in Manila window)
    const [servedToday] = await prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(DISTINCT q.QueueID) as count 
      FROM calls c
      JOIN queues q ON c.QueueID = q.QueueID
      WHERE q.ServiceID IN (${serviceIds.join(",")})
        AND q.Missed = 0 
        AND q.Called = 1 
        AND c.CalledDateTime >= ${startManila}
        AND c.CalledDateTime <= ${endManila}
    `;

    // ✅ Served all time = distinct queues ever served in this department
    const [servedTotal] = await prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(DISTINCT QueueID) as count 
      FROM queues 
      WHERE ServiceID IN (${serviceIds.join(",")}) 
        AND Missed = 0 
        AND Called = 1
    `;

    // Active (waiting now) across the department, for today's queues
    const [active] = await prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(*) as count 
      FROM queues 
      WHERE ServiceID IN (${serviceIds.join(",")}) 
        AND CreatedDateTime >= ${startManila}
        AND CreatedDateTime <= ${endManila}
        AND Missed = 0
        AND Called = 0
    `;

    return NextResponse.json({
      todayQueued: Number(queued.count),
      todayMissed: Number(missed.count),
      todayServed: Number(servedToday.count),
      totalServed: Number(servedTotal.count),
      activeQueue: Number(active.count),
      asOf: new Date().toISOString(),
    });
  } catch (err) {
    console.error("API error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}