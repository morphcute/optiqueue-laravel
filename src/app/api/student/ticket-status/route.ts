// src/app/api/student/ticket-status/route.ts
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

    // Fetch the student ticket with its associated queue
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

    // Get Manila timezone day bounds
    const { startOfDay, endOfDay } = getManilaDayBounds();

    // Determine if this ticket is from a previous Manila day
    const ticketDate = new Date(queue.CreatedDateTime);
    const isFromPreviousDay = ticketDate < startOfDay;

    // Determine the effective service ID (original or transferred)
    const effectiveServiceId =
      queue.TransferredTicket === 1 && queue.TransferredServiceID !== null
        ? queue.TransferredServiceID
        : queue.ServiceID;

    // Get the latest called ticket for THIS SPECIFIC SERVICE today
    // We need to find the queue with the most recent call
    const latestCalledForThisService = await prisma.queue.findFirst({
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
      include: {
        calls: {
          orderBy: {
            CalledDateTime: "desc",
          },
          take: 1,
        },
      },
      orderBy: {
        CreatedDateTime: "desc",
      },
    });

    // Find the actual latest called ticket by checking the Call records
    const queuesWithCalls = await prisma.queue.findMany({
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
      include: {
        calls: {
          orderBy: {
            CalledDateTime: "desc",
          },
          take: 1,
        },
      },
    });

    // Sort by the most recent call time
    const sortedByCallTime = queuesWithCalls
      .filter((q) => q.calls.length > 0)
      .sort((a, b) => {
        const aCallTime = a.calls[0]?.CalledDateTime || new Date(0);
        const bCallTime = b.calls[0]?.CalledDateTime || new Date(0);
        return bCallTime.getTime() - aCallTime.getTime();
      });

    const actualLatestCalled = sortedByCallTime[0] || null;

    // ---- STATUS DERIVATION ----
    let ticketStatus = ticket.status;

    // 🔹 HIGHEST PRIORITY: Check student_tickets completedAt field
    // If completedAt exists, the ticket has been completed (regardless of queue state)
    if (ticket.completedAt) {
      ticketStatus = "completed";
    } 
    // 🔹 Check for explicit flags in queue table
    else if (queue.canceled_by_user) {
      ticketStatus = "canceled";
    } else if (queue.Missed === 1 || queue.was_no_show) {
      ticketStatus = "no_show";
    }
    // 🔹 Only recalculate for tickets without completedAt
    else if (isFromPreviousDay) {
      // 🔹 PREVIOUS DAY TICKETS (before today's Manila midnight)
      if (queue.Called === 0) {
        // Never called yesterday → treat as no_show
        ticketStatus = "no_show";
      } else {
        // Called at least once yesterday → treat as completed
        ticketStatus = "completed";
      }
    } else {
      // 🔹 TODAY'S TICKETS (within today's Manila day)
      
      // First, check explicit states
      if (queue.canceled_by_user) {
        ticketStatus = "canceled";
      } else if (queue.Missed === 1 || queue.was_no_show) {
        ticketStatus = "no_show";
      } else if (queue.Called === 1) {
        // This ticket has been called at least once
        
        if (actualLatestCalled && queue.QueueID === actualLatestCalled.QueueID) {
          // This IS the latest called ticket for this service
          ticketStatus = "serving";
        } else {
          // This was called earlier but is NOT the latest called ticket
          // Therefore, it has been completed (or skipped)
          ticketStatus = "completed";
        }
      } else {
        // Called === 0, ticket has not been called yet
        
        if (actualLatestCalled && queue.CreatedDateTime < actualLatestCalled.CreatedDateTime) {
          // There's a newer ticket that was already called, but this one wasn't
          // This could mean it was skipped or completed without being explicitly called
          ticketStatus = "completed";
        } else {
          // Still waiting in queue
          ticketStatus = "waiting";
        }
      }
    }

    // Persist status changes to student_ticket table
    // Only update if status changed AND ticket doesn't already have completedAt
    if (ticketStatus !== ticket.status && !ticket.completedAt) {
      await prisma.studentTicket.update({
        where: { id: Number(ticketId) },
        data: {
          status: ticketStatus,
          completedAt:
            ticketStatus === "completed"
              ? new Date()
              : null,
        },
      });
    }

    // Count total waiting tickets for this service TODAY (Manila day)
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

    // Calculate position and waitingAhead (only for today's waiting tickets)
    let position = 0;
    let waitingAhead = 0;

    if (!isFromPreviousDay && ticketStatus === "waiting") {
      // Get all waiting tickets for this service in order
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
    } else if (ticketStatus === "serving") {
      // If serving, you're at position 0 with 0 ahead
      position = 0;
      waitingAhead = 0;
    }

    // Get the current serving ticket number for this service
    const currentServingTicketNumber = actualLatestCalled
      ? `${actualLatestCalled.PreferredPrefix ?? ""}${actualLatestCalled.TicketNumber}`
      : null;

    return NextResponse.json({
      status: "success",
      ticketId: ticket.id,
      ticketNumber: fullTicketNumber,
      departmentName: ticket.departmentName,
      serviceName: ticket.serviceName,
      ticketStatus,
      called: queue.Called,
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