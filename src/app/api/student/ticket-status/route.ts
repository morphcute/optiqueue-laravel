import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getManilaDayBounds } from "@/utils/time";

export const dynamic = "force-dynamic";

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

    const ticket = await prisma.studentTicket.findUnique({
      where: { id: Number(ticketId) },
      include: {
        queue: true,
      },
    });

    if (!ticket || !ticket.queue) {
      return NextResponse.json(
        { status: "error", message: "Ticket not found" },
        { status: 404 },
      );
    }

    const queue = ticket.queue;

    // Full ticket number from queue (respects PreferredPrefix)
    const fullTicketNumber = `${queue.PreferredPrefix ?? ""}${queue.TicketNumber}`;

    // 🔹 Manila "today" bounds (UTC dates for PH midnight–23:59:59.999)
    const { startOfDay, endOfDay } = getManilaDayBounds();

    // 🔹 Determine if this ticket is from a previous Manila day
    const ticketDate = new Date(queue.CreatedDateTime);
    const isFromPreviousDay = ticketDate < startOfDay;

    // Effective service: original vs transferred
    const effectiveServiceId =
      queue.TransferredTicket === 1 && queue.TransferredServiceID !== null
        ? queue.TransferredServiceID
        : queue.ServiceID;

    // Latest called ticket for this effective service today (Manila day)
    const latestCalled = await prisma.queue.findFirst({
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
            ServiceID: effectiveServiceId,
          },
          {
            TransferredTicket: 1,
            TransferredServiceID: effectiveServiceId,
          },
        ],
      },
      orderBy: {
        CreatedDateTime: "desc",
      },
      select: {
        QueueID: true,
        TicketNumber: true,
        PreferredPrefix: true,
        CreatedDateTime: true,
      },
    });

    // ---- STATUS DERIVATION ----
    let ticketStatus = ticket.status;
    const called = queue.Called;

    if (isFromPreviousDay) {
      // 🔹 For old tickets (before today's Manila start):
      if (queue.canceled_by_user) {
        ticketStatus = "canceled";
      } else if (queue.Missed === 1 || queue.was_no_show) {
        ticketStatus = "no_show";
      } else if (queue.Called === 0) {
        // Never called yesterday → treat as no_show instead of leaving as "serving"
        ticketStatus = "no_show";
      } else {
        // Called at least once yesterday → treat as completed
        ticketStatus = "completed";
      }
    } else {
      // 🔹 For today's tickets, use your existing same‑day logic
      if (queue.canceled_by_user) {
        ticketStatus = "canceled";
      } else if (queue.Missed === 1 || queue.was_no_show) {
        ticketStatus = "no_show";
      } else if (
        queue.Called === 1 &&
        latestCalled &&
        queue.QueueID === latestCalled.QueueID
      ) {
        ticketStatus = "serving";
      } else if (
        latestCalled &&
        queue.CreatedDateTime < latestCalled.CreatedDateTime
      ) {
        if (queue.Called === 1) {
          ticketStatus = "completed";
        } else {
          ticketStatus = "waiting";
        }
      } else {
        ticketStatus = "waiting";
      }
    }

    // 🔹 Persist status on student_ticket if it changed
    if (ticketStatus !== ticket.status) {
      await prisma.studentTicket.update({
        where: { id: Number(ticketId) },
        data: {
          status: ticketStatus,
          completedAt:
            ticketStatus === "completed" && !ticket.completedAt
              ? new Date()
              : ticket.completedAt,
        },
      });
    }

    // 🔹 Total waiting for this effective service today (Manila day)
    const totalWaiting = await prisma.queue.count({
      where: {
        CreatedDateTime: {
          gte: startOfDay,
          lte: endOfDay,
        },
        Called: 0,
        Missed: 0,
        canceled_by_user: false,
        was_no_show: false,
        OR: [
          {
            TransferredTicket: 0,
            ServiceID: effectiveServiceId,
          },
          {
            TransferredTicket: 1,
            TransferredServiceID: effectiveServiceId,
          },
        ],
      },
    });

    // 🔹 Position & waitingAhead (only for today's tickets)
    let position = 0;
    let waitingAhead = 0;

    if (!isFromPreviousDay) {
      const serviceQueues = await prisma.queue.findMany({
        where: {
          CreatedDateTime: {
            gte: startOfDay,
            lte: endOfDay,
          },
          Called: 0,
          Missed: 0,
          canceled_by_user: false,
          was_no_show: false,
          OR: [
            {
              TransferredTicket: 0,
              ServiceID: effectiveServiceId,
            },
            {
              TransferredTicket: 1,
              TransferredServiceID: effectiveServiceId,
            },
          ],
        },
        orderBy: {
          CreatedDateTime: "asc",
        },
        select: {
          QueueID: true,
        },
      });

      const idx = serviceQueues.findIndex((q) => q.QueueID === queue.QueueID);
      position = idx === -1 ? 0 : idx + 1;
      waitingAhead = Math.max(0, position - 1);
    }

    const currentServingTicketNumber = latestCalled
      ? `${latestCalled.PreferredPrefix ?? ""}${latestCalled.TicketNumber}`
      : null;

    return NextResponse.json({
      status: "success",
      ticketId: ticket.id,
      ticketNumber: fullTicketNumber,
      departmentName: ticket.departmentName,
      serviceName: ticket.serviceName,
      ticketStatus,
      called,
      currentServingTicketNumber,
      totalWaiting,
      position,
      waitingAhead,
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
