import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const startTime = performance.now();

    // 🔥 OPTIMIZATION 1: Get all departments
    const departments = await prisma.department.findMany({
      select: {
        departmentId: true,
        name: true,
      },
      orderBy: {
        name: "asc",
      },
    });

    // 🔥 OPTIMIZATION 2: Get all waiting queues grouped by service
    const queues = await prisma.queue.findMany({
      where: {
        Called: 0,
        Missed: 0,
        canceled_by_user: false,
      },
      select: {
        QueueID: true,
        PreferredPrefix: true,
        DefaultNumber: true,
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
      `Fetched department tickets in ${(endTime - startTime).toFixed(2)}ms`
    );

    // 🔥 OPTIMIZATION 3: Group tickets by department in memory
    const departmentTickets: { [key: string]: string[] } = {};

    // Initialize all departments
    departments.forEach((dept: { departmentId: number; name: string }) => {
      departmentTickets[dept.name] = [];
    });

    // Group queues by department and limit to 3 per department
    const queuesByDept = new Map<number, Array<typeof queues[0]>>();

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

    // Build ticket numbers
    departments.forEach((dept: { departmentId: number; name: string }) => {
      const deptQueues = queuesByDept.get(dept.departmentId) || [];

      const tickets = deptQueues.map((q) => {
        const ticketNum = String(q.DefaultNumber).padStart(4, "0");
        return `${q.PreferredPrefix}${ticketNum}`;
      });

      // Fill empty slots with "-"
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
      { status: 500 }
    );
  }
}