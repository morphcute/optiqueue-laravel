import { prisma } from "@/lib/prisma";
import { getManilaDayBounds } from "@/utils/time";

export type TicketStatus = 
  | "waiting"
  | "called"
  | "serving"
  | "completed"
  | "no_show"
  | "canceled";

export async function getCorrectTicketStatus(queueId: number): Promise<TicketStatus> {
  const { startOfDay, endOfDay } = getManilaDayBounds();
  
  const queue = await prisma.queue.findUnique({
    where: { QueueID: queueId },
    include: {
      calls: {
        orderBy: { CalledDateTime: "desc" },
        take: 1,
      },
    },
  });

  if (!queue) return "canceled"; // Or error

  const ticketDate = new Date(queue.CreatedDateTime);
  const isFromPreviousDay = ticketDate < startOfDay;

  // 1. Canceled
  if (queue.canceled_by_user) return "canceled";

  // 2. No Show / Missed
  if (queue.Missed === 1 || queue.was_no_show) return "no_show";

  // 3. Expired (Previous Day & Not Called)
  if (isFromPreviousDay) {
    if (queue.Called === 0) return "no_show";
    return "completed"; // If called yesterday, it's done.
  }

  // 4. Called Logic
  if (queue.Called === 1) {
    // Check if this specific ticket is currently being served or finished.
    // Logic: If the counter that called this ticket has called someone else AFTER this ticket, then this ticket is completed.
    
    const thisTicketCall = await prisma.call.findFirst({
      where: { QueueID: queue.QueueID },
      orderBy: { CalledDateTime: 'desc' }
    });

    if (thisTicketCall) {
      const newerCallBySameCounter = await prisma.call.findFirst({
        where: {
          CountersID: thisTicketCall.CountersID,
          CalledDateTime: { gt: thisTicketCall.CalledDateTime }
        }
      });

      if (newerCallBySameCounter) {
        return "completed";
      } else {
        // Additional check: Is the counter now on break? 
        // If counter is on break, ticket is technically "serving" (paused) or completed?
        // Usually "serving" until next call.
        return "serving";
      }
    } else {
      // Fallback: Called=1 but no Call record (should not happen)
      // Assume completed to be safe, or serving?
      // Let's check global latest call for this service
      return "completed";
    }
  }

  // 5. Waiting
  return "waiting";
}

export async function updateTicketStatus(ticketId: number) {
  const ticket = await prisma.studentTicket.findUnique({
    where: { id: ticketId },
  });

  if (!ticket) return null;

  const newStatus = await getCorrectTicketStatus(ticket.queueId);

  // Calculate waiting count if status is waiting
  let waitingCount = 0;
  if (newStatus === "waiting") {
    // Count queues for same service created before this one, and not called/missed/canceled
    const queue = await prisma.queue.findUnique({ where: { QueueID: ticket.queueId } });
    if (queue) {
      const effectiveServiceId = queue.TransferredTicket === 1 && queue.TransferredServiceID 
        ? queue.TransferredServiceID 
        : queue.ServiceID;
        
      const { startOfDay, endOfDay } = getManilaDayBounds();
      
      waitingCount = await prisma.queue.count({
        where: {
          CreatedDateTime: {
            gte: startOfDay,
            lte: endOfDay,
            lt: queue.CreatedDateTime // Created BEFORE me
          },
          Called: 0,
          Missed: 0,
          canceled_by_user: false,
          OR: [
            { TransferredTicket: 0, ServiceID: effectiveServiceId },
            { TransferredTicket: 1, TransferredServiceID: effectiveServiceId }
          ]
        }
      });
    }
  }

  // Update DB if changed
  if (ticket.status !== newStatus || (newStatus === 'waiting' && ticket.position !== waitingCount)) {
    // Note: 'position' field in StudentTicket seems to be used as 'waiting count' in some contexts
    // but the schema says 'position'. Let's update 'waiting' in the API response, but DB field?
    // DB has 'position'.
    
    // Actually, 'position' usually means "My number in line" (1st, 2nd, 3rd).
    // waitingCount is "How many ahead".
    // Position = waitingCount + 1.
    
    await prisma.studentTicket.update({
      where: { id: ticketId },
      data: {
        status: newStatus,
        // We don't necessarily update position here unless we want to keep it fresh
        // position: waitingCount + 1 
      }
    });
  }

  return {
    status: newStatus,
    waiting: waitingCount
  };
}
