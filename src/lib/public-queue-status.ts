import { prisma } from "@/lib/prisma";
import { getManilaDayBounds, getManilaTimeString } from "@/utils/time";

function formatTicketNumber(ticketNumber: string | number, prefix: string): string {
  const numericPart = String(ticketNumber).replace(/[^0-9]/g, "");
  return `${prefix}${numericPart.padStart(3, "0")}`;
}

export interface ServiceQueueItem {
  serviceId: number;
  serviceName: string;
  prefix: string;
  nowServing: string | null;
  nowServingCallId: number | null;
  waitingTickets: string[];
  totalWaiting: number;
  totalServed: number;
}

export interface DepartmentWithQueues {
  departmentId: number;
  departmentName: string;
  services: ServiceQueueItem[];
}

export interface PublicStatusResult {
  status: "success";
  departments: DepartmentWithQueues[];
  timestamp: string;
}

export async function getPublicStatus(): Promise<PublicStatusResult> {
  const { startOfDay, endOfDay } = getManilaDayBounds();
  const departments = await prisma.department.findMany({
    include: {
      services: {
        select: { ServiceID: true, Name: true, Prefix: true },
      },
    },
    orderBy: { name: "asc" },
  });

  const departmentsWithQueues = await Promise.all(
    departments.map(async (dept) => {
      const servicesWithQueues = await Promise.all(
        dept.services.map(async (service) => {
          const serviceId = service.ServiceID;
          const servicePrefix = service.Prefix;
          const waitingTickets = await prisma.queue.findMany({
            where: {
              CreatedDateTime: { gte: startOfDay, lte: endOfDay },
              Called: 0,
              Missed: 0,
              canceled_by_user: false,
              OR: [
                { TransferredTicket: 0, ServiceID: serviceId },
                { TransferredTicket: 1, TransferredServiceID: serviceId },
              ],
            },
            select: {
              TicketNumber: true,
              PreferredPrefix: true,
              CreatedDateTime: true,
            },
            orderBy: { CreatedDateTime: "asc" },
            take: 10,
          });
          const nowServing = await prisma.queue.findFirst({
            where: {
              CreatedDateTime: { gte: startOfDay, lte: endOfDay },
              Called: 1,
              Missed: 0,
              OR: [
                { TransferredTicket: 0, ServiceID: serviceId },
                { TransferredTicket: 1, TransferredServiceID: serviceId },
              ],
            },
            select: {
              QueueID: true,
              TicketNumber: true,
              PreferredPrefix: true,
              CreatedDateTime: true,
            },
            orderBy: { CreatedDateTime: "desc" },
          });
          let nowServingCallId: number | null = null;
          if (nowServing) {
            const latestCall = await prisma.call.findFirst({
              where: { QueueID: nowServing.QueueID },
              orderBy: { CallID: "desc" },
              select: { CallID: true },
            });
            nowServingCallId = latestCall?.CallID ?? null;
          }
          const totalWaiting = await prisma.queue.count({
            where: {
              CreatedDateTime: { gte: startOfDay, lte: endOfDay },
              Called: 0,
              Missed: 0,
              canceled_by_user: false,
              OR: [
                { TransferredTicket: 0, ServiceID: serviceId },
                { TransferredTicket: 1, TransferredServiceID: serviceId },
              ],
            },
          });
          const totalServed = await prisma.queue.count({
            where: {
              CreatedDateTime: { gte: startOfDay, lte: endOfDay },
              Called: 1,
              Missed: 0,
              OR: [
                { TransferredTicket: 0, ServiceID: serviceId },
                { TransferredTicket: 1, TransferredServiceID: serviceId },
              ],
            },
          });
          return {
            serviceId,
            serviceName: service.Name,
            prefix: servicePrefix,
            nowServing: nowServing
              ? formatTicketNumber(
                  nowServing.TicketNumber,
                  nowServing.PreferredPrefix ?? servicePrefix,
                )
              : null,
            nowServingCallId,
            waitingTickets: waitingTickets.map((t) =>
              formatTicketNumber(t.TicketNumber, t.PreferredPrefix ?? servicePrefix),
            ),
            totalWaiting,
            totalServed,
          };
        }),
      );
      return {
        departmentId: dept.departmentId,
        departmentName: dept.name,
        services: servicesWithQueues,
      };
    }),
  );

  return {
    status: "success",
    departments: departmentsWithQueues,
    timestamp: getManilaTimeString(),
  };
}
