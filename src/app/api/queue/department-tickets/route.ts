import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTodayPhilippineRange } from "@/lib/day-range"; // Import your helper

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const startTime = performance.now();

    // 1) Use your Philippine Timezone helper for the date range
    const { start: startOfDay, end: endOfDay } = getTodayPhilippineRange();

    // 2) Fetch departments
    const departments = await prisma.department.findMany({
      select: {
        departmentId: true,
        name: true,
      },
      orderBy: {
        name: "asc",
      },
    });

    // 3) Fetch queues using the PHT-synced range
    const queues = await prisma.queue.findMany({
      where: {
        Called: 0,
        Missed: 0,
        canceled_by_user: false,
        CreatedDateTime: {
          gte: startOfDay,
          lte: endOfDay, // Use lte (less than or equal) to include the final ms of the day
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
    console.log(`Fetched tickets in ${(endTime - startTime).toFixed(2)}ms for PHT Range`);

    // 4) Prepare result structure
    const departmentTickets: { [key: string]: string[] } = {};
    departments.forEach((dept) => {
      departmentTickets[dept.name] = [];
    });

    // 5) Group and limit to 3 per department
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

    // 6) Final Formatting
    departments.forEach((dept) => {
      const deptQueues = queuesByDept.get(dept.departmentId) || [];
      const tickets = deptQueues.map((q) => `${q.PreferredPrefix}${q.TicketNumber}`);

      // Pad with "-" to maintain UI consistency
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