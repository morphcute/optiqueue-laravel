import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const startTime = performance.now();

    // 1) Fetch all departments (for consistent ordering / keys)
    const departments = await prisma.department.findMany({
      select: {
        departmentId: true,
        name: true,
      },
      orderBy: {
        name: "asc",
      },
    });

    // 2) Limit queues to TODAY only
    const now = new Date();
    const startOfDay = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    const endOfDay = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
    );

    // 3) Fetch all waiting queues for today
    const queues = await prisma.queue.findMany({
      where: {
        Called: 0,
        Missed: 0,
        canceled_by_user: false,
        CreatedDateTime: {
          gte: startOfDay,
          lt: endOfDay,
        },
      },
      select: {
        QueueID: true,
        PreferredPrefix: true,
        TicketNumber: true, // 👈 use TicketNumber, not DefaultNumber
        ServiceID: true,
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
    console.log(
      `Fetched department tickets in ${(endTime - startTime).toFixed(2)}ms`,
    );

    // 4) Prepare result structure
    const departmentTickets: { [key: string]: string[] } = {};

    // Initialize keys for all departments
    departments.forEach((dept) => {
      departmentTickets[dept.name] = [];
    });

    // 5) Group queues by department and cap at 3 tickets per department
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

    // 6) Build PreferredPrefix + TicketNumber strings
    departments.forEach((dept) => {
      const deptQueues = queuesByDept.get(dept.departmentId) || [];

      const tickets = deptQueues.map((q) => {
        // TicketNumber already stores the numeric part, e.g. "1000"
        return `${q.PreferredPrefix}${q.TicketNumber}`;
      });

      // Pad to 3 slots with "-"
      while (tickets.length < 3) {
        tickets.push("-");
      }

      departmentTickets[dept.name] = tickets;
    });

    return NextResponse.json({
      status: "success",
      tickets: departmentTickets,
    });
  } catch (error) {
    console.error("Error fetching department tickets:", error);
    return NextResponse.json(
      { status: "error", message: "Failed to fetch department tickets" },
      { status: 500 },
    );
  }
}
