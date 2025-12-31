// src/app/api/queue/public-status/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// Helper function to format ticket number
function formatTicketNumber(ticketNumber: string | number, prefix: string): string {
  const numericPart = String(ticketNumber).replace(/[^0-9]/g, ''); // Extract only numbers
  return `${prefix}${numericPart.padStart(3, "0")}`;
}

export async function GET() {
  try {
    // Get today's date range
    const now = new Date();
    const startOfDay = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      0,
      0,
      0,
      0
    );
    const endOfDay = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      23,
      59,
      59,
      999
    );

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
      orderBy: {
        name: "asc",
      },
    });

    // For each service, get the queue statistics
    const departmentsWithQueues = await Promise.all(
      departments.map(
        async (dept: {
          departmentId: number;
          name: string;
          services: Array<{
            ServiceID: number;
            Name: string;
            Prefix: string;
          }>;
        }) => {
          const servicesWithQueues = await Promise.all(
            dept.services.map(async (service) => {
              // Get waiting tickets (not called, not missed, not canceled)
              const waitingTickets = await prisma.queue.findMany({
                where: {
                  ServiceID: service.ServiceID,
                  CreatedDateTime: {
                    gte: startOfDay,
                    lte: endOfDay,
                  },
                  Called: 0,
                  Missed: 0,
                  canceled_by_user: false,
                },
                select: {
                  TicketNumber: true,
                  CreatedDateTime: true,
                },
                orderBy: {
                  CreatedDateTime: "asc",
                },
                take: 10, // Show only next 10 tickets
              });

              // Get currently being served ticket with QueueID
              const nowServing = await prisma.queue.findFirst({
                where: {
                  ServiceID: service.ServiceID,
                  CreatedDateTime: {
                    gte: startOfDay,
                    lte: endOfDay,
                  },
                  Called: 1,
                  Missed: 0,
                },
                select: {
                  QueueID: true,
                  TicketNumber: true,
                },
                orderBy: {
                  CreatedDateTime: "desc",
                },
              });

              // Get the latest Call record for the currently serving ticket
              let nowServingCallId = null;
              if (nowServing) {
                const latestCall = await prisma.call.findFirst({
                  where: {
                    QueueID: nowServing.QueueID,
                  },
                  orderBy: {
                    CallID: "desc", // Get the most recent call
                  },
                  select: {
                    CallID: true,
                  },
                });
                nowServingCallId = latestCall?.CallID || null;
              }

              // Get total waiting count
              const totalWaiting = await prisma.queue.count({
                where: {
                  ServiceID: service.ServiceID,
                  CreatedDateTime: {
                    gte: startOfDay,
                    lte: endOfDay,
                  },
                  Called: 0,
                  Missed: 0,
                  canceled_by_user: false,
                },
              });

              // Get total served today
              const totalServed = await prisma.queue.count({
                where: {
                  ServiceID: service.ServiceID,
                  CreatedDateTime: {
                    gte: startOfDay,
                    lte: endOfDay,
                  },
                  Called: 1,
                  Missed: 0,
                },
              });

              return {
                serviceId: service.ServiceID,
                serviceName: service.Name,
                prefix: service.Prefix,
                nowServing: nowServing
                  ? formatTicketNumber(nowServing.TicketNumber, service.Prefix)
                  : null,
                nowServingCallId,
                waitingTickets: waitingTickets.map((t) =>
                  formatTicketNumber(t.TicketNumber, service.Prefix)
                ),
                totalWaiting,
                totalServed,
              };
            })
          );

          return {
            departmentId: dept.departmentId,
            departmentName: dept.name,
            services: servicesWithQueues,
          };
        }
      )
    );

    return NextResponse.json(
      {
        status: "success",
        departments: departmentsWithQueues,
        timestamp: new Date().toISOString(),
      },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("Error fetching public queue status:", error);
    return NextResponse.json(
      { status: "error", message: "Failed to fetch queue status" },
      { status: 500 }
    );
  }
}