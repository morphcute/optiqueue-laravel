// src/app/api/queue/public-status/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getManilaDayBounds, getManilaTimeString } from "@/utils/time";

export const dynamic = "force-dynamic";

// Helper function to format ticket number from numeric + prefix
function formatTicketNumber(ticketNumber: string | number, prefix: string): string {
  const numericPart = String(ticketNumber).replace(/[^0-9]/g, ""); // Extract only numbers
  return `${prefix}${numericPart.padStart(3, "0")}`;
}

export async function GET() {
  try {
    // Use Manila timezone day bounds
    const { startOfDay, endOfDay } = getManilaDayBounds();

    console.log("📅 Manila Day Bounds:", {
      start: startOfDay.toISOString(),
      end: endOfDay.toISOString(),
      manilaTime: getManilaTimeString(),
    });

    // Get all departments with their services
    const departments = await prisma.department.findMany({
      include: {
        services: {
          select: {
            ServiceID: true,
            Name: true,
            Prefix: true,
          },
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

            // Waiting tickets by effective service:
            // - non-transferred: ServiceID = serviceId
            // - transferred: TransferredServiceID = serviceId
            const waitingTickets = await prisma.queue.findMany({
              where: {
                CreatedDateTime: {
                  gte: startOfDay,
                  lte: endOfDay,
                },
                Called: 0,
                Missed: 0,
                canceled_by_user: false,
                OR: [
                  {
                    TransferredTicket: 0,
                    ServiceID: serviceId,
                  },
                  {
                    TransferredTicket: 1,
                    TransferredServiceID: serviceId,
                  },
                ],
              },
              select: {
                TicketNumber: true,      // numeric
                PreferredPrefix: true,   // actual prefix used
                CreatedDateTime: true,
              },
              orderBy: { CreatedDateTime: "asc" },
              take: 10,
            });

            // Currently being served: last called ticket for this effective service
            const nowServing = await prisma.queue.findFirst({
              where: {
                CreatedDateTime: {
                  gte: startOfDay,
                  lte: endOfDay,
                },
                Called: 1,
                Missed: 0,
                OR: [
                  {
                    TransferredTicket: 0,
                    ServiceID: serviceId,
                  },
                  {
                    TransferredTicket: 1,
                    TransferredServiceID: serviceId,
                  },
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

            // Latest CallID for that queue row
            let nowServingCallId: number | null = null;
            if (nowServing) {
              const latestCall = await prisma.call.findFirst({
                where: { QueueID: nowServing.QueueID },
                orderBy: { CallID: "desc" },
                select: { CallID: true },
              });
              nowServingCallId = latestCall?.CallID ?? null;
            }

            // Total waiting by effective service
            const totalWaiting = await prisma.queue.count({
              where: {
                CreatedDateTime: {
                  gte: startOfDay,
                  lte: endOfDay,
                },
                Called: 0,
                Missed: 0,
                canceled_by_user: false,
                OR: [
                  {
                    TransferredTicket: 0,
                    ServiceID: serviceId,
                  },
                  {
                    TransferredTicket: 1,
                    TransferredServiceID: serviceId,
                  },
                ],
              },
            });

            // Total served today by effective service
            const totalServed = await prisma.queue.count({
              where: {
                CreatedDateTime: {
                  gte: startOfDay,
                  lte: endOfDay,
                },
                Called: 1,
                Missed: 0,
                OR: [
                  {
                    TransferredTicket: 0,
                    ServiceID: serviceId,
                  },
                  {
                    TransferredTicket: 1,
                    TransferredServiceID: serviceId,
                  },
                ],
              },
            });

            return {
              serviceId: serviceId,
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
                formatTicketNumber(
                  t.TicketNumber,
                  t.PreferredPrefix ?? servicePrefix,
                ),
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

    return NextResponse.json(
      {
        status: "success",
        departments: departmentsWithQueues,
        timestamp: getManilaTimeString(), // ✅ Now returns Manila time
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      },
    );
  } catch (error) {
    console.error("Error fetching public queue status:", error);
    return NextResponse.json(
      { status: "error", message: "Failed to fetch queue status" },
      { status: 500 },
    );
  }
}