// ========================================
// src/app/api/queue/department-tickets/route.ts
// ========================================
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getManilaDayBounds } from "@/utils/time";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const startTime = performance.now();

    const { startOfDay, endOfDay } = getManilaDayBounds();

    const departments = await prisma.department.findMany({
      select: {
        departmentId: true,
        name: true,
      },
      orderBy: {
        name: "asc",
      },
    });

    const queues = await prisma.queue.findMany({
      where: {
        Called: 0,
        Missed: 0,
        canceled_by_user: false,
        CreatedDateTime: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
      select: {
        QueueID: true,
        PreferredPrefix: true,
        TicketNumber: true,
        service: {
          select: {
            departmentId: true,
          },
        },
      },
      orderBy: {
        QueueID: "asc",
      },
    });

    const endTime = performance.now();
    console.log(`Fetched tickets in ${(endTime - startTime).toFixed(2)}ms`);

    const departmentTickets: { [key: string]: string[] } = {};
    departments.forEach((dept) => {
      departmentTickets[dept.name] = [];
    });

    const queuesByDept = new Map<number, Array<(typeof queues)[0]>>();

    for (const queue of queues) {
      const deptId = queue.service.departmentId;
      if (!queuesByDept.has(deptId)) {
        queuesByDept.set(deptId, []);
      }

      const deptQueues = queuesByDept.get(deptId)!;
      if (deptQueues.length < 3) {
        deptQueues.push(queue);
      }
    }

    departments.forEach((dept) => {
      const deptQueues = queuesByDept.get(dept.departmentId) || [];
      const tickets = deptQueues.map((q) => `${q.PreferredPrefix}${q.TicketNumber}`);

      while (tickets.length < 3) {
        tickets.push("-");
      }
      departmentTickets[dept.name] = tickets;
    });

    return NextResponse.json({
      status: "success",
      tickets: departmentTickets,
    });
  } catch (error: any) {
    console.error("Error fetching department tickets:", error);
    return NextResponse.json(
      { status: "error", message: error.message },
      { status: 500 }
    );
  }
}