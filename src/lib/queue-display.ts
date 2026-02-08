import { prisma } from "@/lib/prisma";
import { getManilaDayBounds } from "@/utils/time";

export interface DisplayCallItem {
  CallID: number;
  CounterName: string;
  Prefix: string;
  TicketNumber: string;
  ServiceName: string;
  CalledDateTime: Date;
}

export interface DepartmentTicketsMap {
  [key: string]: string[];
}

/**
 * Fetch display calls (ticket calls per counter) since the given date.
 * Used by both GET /api/queue/display-calls and SSE display stream.
 */
export async function getDisplayCalls(since: Date): Promise<DisplayCallItem[]> {
  const calls = await prisma.call.findMany({
    where: {
      CalledDateTime: { gt: since },
      queue: { Called: 1, Missed: 0 },
    },
    select: {
      CallID: true,
      CalledDateTime: true,
      counter: { select: { Name: true } },
      queue: {
        select: {
          PreferredPrefix: true,
          TicketNumber: true,
          ServiceID: true,
          TransferredTicket: true,
          TransferredServiceID: true,
        },
      },
    },
    orderBy: { CalledDateTime: "desc" },
    take: 200,
  });

  const serviceIds = [
    ...new Set(
      calls.map((c) => {
        const q = c.queue;
        return q.TransferredTicket === 1 && q.TransferredServiceID !== null
          ? q.TransferredServiceID
          : q.ServiceID;
      }),
    ),
  ];

  let serviceMap: Record<number, string> = {};
  if (serviceIds.length > 0) {
    const services = await prisma.service.findMany({
      where: { ServiceID: { in: serviceIds } },
      select: { ServiceID: true, Name: true },
    });
    serviceMap = Object.fromEntries(services.map((s) => [s.ServiceID, s.Name]));
  }

  const counterCallMap: Record<string, DisplayCallItem> = {};
  for (const call of calls) {
    const counterName = call.counter.Name;
    const q = call.queue;
    const effectiveServiceId =
      q.TransferredTicket === 1 && q.TransferredServiceID !== null
        ? q.TransferredServiceID
        : q.ServiceID;
    const fullTicket = (q.PreferredPrefix ?? "") + String(q.TicketNumber ?? "");
    const existing = counterCallMap[counterName];
    if (
      !existing ||
      new Date(call.CalledDateTime) > new Date(existing.CalledDateTime)
    ) {
      counterCallMap[counterName] = {
        CallID: call.CallID,
        CounterName: counterName,
        Prefix: q.PreferredPrefix ?? "",
        TicketNumber: fullTicket,
        ServiceName: serviceMap[effectiveServiceId] || "Unknown",
        CalledDateTime: call.CalledDateTime,
      };
    }
  }
  return Object.values(counterCallMap);
}

/**
 * Fetch department tickets (waiting tickets by department) for the display table.
 * Used by both GET /api/queue/department-tickets and SSE display stream.
 */
export async function getDepartmentTickets(): Promise<DepartmentTicketsMap> {
  const { startOfDay, endOfDay } = getManilaDayBounds();
  const departments = await prisma.department.findMany({
    select: { departmentId: true, name: true },
    orderBy: { name: "asc" },
  });
  const queues = await prisma.queue.findMany({
    where: {
      Called: 0,
      Missed: 0,
      canceled_by_user: false,
      CreatedDateTime: { gte: startOfDay, lte: endOfDay },
    },
    select: {
      QueueID: true,
      PreferredPrefix: true,
      TicketNumber: true,
      service: { select: { departmentId: true } },
    },
    orderBy: { QueueID: "asc" },
  });

  const departmentTickets: DepartmentTicketsMap = {};
  departments.forEach((dept) => {
    departmentTickets[dept.name] = [];
  });
  const queuesByDept = new Map<number, typeof queues>();
  for (const queue of queues) {
    const deptId = queue.service.departmentId;
    if (!queuesByDept.has(deptId)) queuesByDept.set(deptId, []);
    const arr = queuesByDept.get(deptId)!;
    if (arr.length < 3) arr.push(queue);
  }
  departments.forEach((dept) => {
    const deptQueues = queuesByDept.get(dept.departmentId) || [];
    const tickets = deptQueues.map(
      (q) => `${q.PreferredPrefix}${q.TicketNumber}`
    );
    while (tickets.length < 3) tickets.push("-");
    departmentTickets[dept.name] = tickets;
  });
  return departmentTickets;
}
