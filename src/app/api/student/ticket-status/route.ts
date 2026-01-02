import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const ticketId = searchParams.get("ticketId");

    if (!ticketId) {
      return NextResponse.json(
        { status: "error", message: "ticketId is required" },
        { status: 400 }
      );
    }

    // Load student ticket with its queue
    const ticket = await prisma.studentTicket.findUnique({
      where: { id: Number(ticketId) },
      include: {
        queue: true,
      },
    });

    if (!ticket || !ticket.queue) {
      return NextResponse.json(
        { status: "error", message: "Ticket not found" },
        { status: 404 }
      );
    }

    const queue = ticket.queue;

    // Limit to today's queues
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

    // Find the latest Called = 1 for this service (the only one that should be "serving")
    const latestCalled = await prisma.queue.findFirst({
      where: {
        ServiceID: queue.ServiceID,
        CreatedDateTime: {
          gte: startOfDay,
          lte: endOfDay,
        },
        Called: 1,
      },
      orderBy: {
        CreatedDateTime: "desc", // newest called ticket
      },
      select: {
        QueueID: true,
        TicketNumber: true,
        CreatedDateTime: true,
      },
    });

    // ---- STATUS DERIVATION (using CreatedDateTime) ----
    let ticketStatus = ticket.status;
    const called = queue.Called; // 0 or 1

    if (queue.canceled_by_user) {
      ticketStatus = "canceled";
    } else if (queue.Missed === 1) {
      ticketStatus = "no_show";
    } else if (
      // Only the most recently called ticket is "serving"
      queue.Called === 1 &&
      latestCalled &&
      queue.QueueID === latestCalled.QueueID
    ) {
      ticketStatus = "serving";
    } else if (
      latestCalled &&
      queue.CreatedDateTime < latestCalled.CreatedDateTime
    ) {
      // This ticket was created before the latest called ticket -> it has already been served
      ticketStatus = "completed";
    } else {
      ticketStatus = "waiting";
    }

    // Persist status on student_ticket if it changed
    if (ticketStatus !== ticket.status) {
      await prisma.studentTicket.update({
        where: { id: Number(ticketId) },
        data: {
          status: ticketStatus,
          completedAt:
            ticketStatus === "completed" ? new Date() : ticket.completedAt,
        },
      });
    }

    // 1) Total waiting for this service
    const totalWaiting = await prisma.queue.count({
      where: {
        ServiceID: queue.ServiceID,
        CreatedDateTime: {
          gte: startOfDay,
          lte: endOfDay,
        },
        Called: 0,
        Missed: 0,
        canceled_by_user: false,
        was_no_show: false,
      },
    });

    // 2) This ticket's position & "ahead of you"
    const serviceQueues = await prisma.queue.findMany({
      where: {
        ServiceID: queue.ServiceID,
        CreatedDateTime: {
          gte: startOfDay,
          lte: endOfDay,
        },
        Called: 0,
        Missed: 0,
        canceled_by_user: false,
        was_no_show: false,
      },
      orderBy: {
        CreatedDateTime: "asc",
      },
      select: {
        QueueID: true,
      },
    });

    const idx = serviceQueues.findIndex((q) => q.QueueID === queue.QueueID);
    const position = idx === -1 ? 0 : idx + 1;
    const waitingAhead = Math.max(0, position - 1);

    return NextResponse.json({
      status: "success",
      ticketId: ticket.id,
      ticketNumber: ticket.ticketNumber,
      departmentName: ticket.departmentName,
      serviceName: ticket.serviceName,
      ticketStatus,
      called, // 0 or 1
      currentServingTicketNumber: latestCalled?.TicketNumber || null,
      totalWaiting,
      position,
      waitingAhead,
      createdAt: ticket.createdAt,
    });
  } catch (error) {
    console.error("ticket-status error:", error);
    return NextResponse.json(
      { status: "error", message: "Server error" },
      { status: 500 }
    );
  }
}
