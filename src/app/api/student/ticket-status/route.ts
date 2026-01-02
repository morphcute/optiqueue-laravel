// src/app/api/student/ticket-status/route.ts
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

    // Load student ticket with its queue + service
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

    // Determine ticket status based on queue state
    let ticketStatus = ticket.status; // Start with current status

    if (queue.canceled_by_user) {
      ticketStatus = "canceled";
    } else if (queue.Missed === 1) {
      ticketStatus = "no_show";
    } else if (queue.Called === 1) {
      // Queue has been called - update to "called" or "completed"
      ticketStatus = "completed"; // Change from "called" to "completed" for better UX
    } else {
      ticketStatus = "waiting";
    }

    // Update StudentTicket status if it changed
    if (ticketStatus !== ticket.status) {
      await prisma.studentTicket.update({
        where: { id: Number(ticketId) },
        data: { status: ticketStatus },
      });
    }

    // Limit to today's queues (same as public-status)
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

    // 1) Total waiting for this service (like public page "Waiting: 39")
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

    // 2) This ticket's position and "ahead of you" based on queue order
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
        CreatedDateTime: "asc", // same ordering as public-status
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
      ticketStatus: ticketStatus, // ← Returns synced status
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