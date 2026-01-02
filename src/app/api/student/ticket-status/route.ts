// src/app/api/student/ticket-status/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const ticketId = searchParams.get("ticketId");

    if (!ticketId) {
      return NextResponse.json(
        { status: "error", message: "ticketId is required" },
        { status: 400 },
      );
    }

    // Load student ticket with its queue + service
    const ticket = await prisma.studentTicket.findUnique({
      where: { id: Number(ticketId) },
      include: {
        queue: {
          include: {
            service: true,
          },
        },
      },
    });

    if (!ticket) {
      return NextResponse.json(
        { status: "error", message: "Ticket not found" },
        { status: 404 },
      );
    }

    const queue = ticket.queue;

    // 1) Total waiting for this service (like public page "Waiting: 39")
    const totalWaiting = await prisma.queue.count({
      where: {
        ServiceID: queue.ServiceID,
        Called: 0,
        Missed: 0,
        canceled_by_user: false,
        was_no_show: false,
      },
    });

    // 2) This ticket's position and "ahead of you"
    const serviceQueues = await prisma.queue.findMany({
      where: {
        ServiceID: queue.ServiceID,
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
      totalWaiting,   // use this for "Waiting: 39"
      position,       // "#3"
      waitingAhead,   // "2 people waiting ahead"
      createdAt: ticket.createdAt,
    });
  } catch (error) {
    console.error("ticket-status error:", error);
    return NextResponse.json(
      { status: "error", message: "Server error" },
      { status: 500 },
    );
  }
}
