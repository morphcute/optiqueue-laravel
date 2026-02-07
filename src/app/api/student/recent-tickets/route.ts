import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { updateTicketStatus } from "@/lib/queue-status";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await auth();

  if (!session?.user?.email) {
    return NextResponse.json([], { status: 200 });
  }

  const user = await prisma.user.findFirst({
    where: {
      Email: session.user.email,
      status: "Active",
    },
  });

  if (!user) {
    return NextResponse.json([], { status: 200 });
  }

  const tickets = await prisma.studentTicket.findMany({
    where: { userId: user.UserID },
    include: {
      queue: {
        select: {
          PreferredPrefix: true,
          TicketNumber: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  // Update status for recent tickets (top 10) to ensure consistency
  // This matches the logic in dashboard/page.tsx
  const enhancedTickets = await Promise.all(
    tickets.map(async (t, index) => {
      let waiting = undefined;
      let position = t.position;
      let status = t.status;

      // Only check status for the most recent 10 tickets or if the ticket is active
      // to save performance while ensuring accuracy
      const isActive = ["waiting", "called", "serving"].includes(t.status);
      
      if (index < 10 || isActive) {
        try {
          const result = await updateTicketStatus(t.id);
          if (result) {
            status = result.status;
            waiting = result.waiting;
            // Note: position might not change often but waiting count does
          }
        } catch (e) {
          console.error(`Failed to update ticket ${t.id} status in recent-tickets API`, e);
        }
      }

      const fullTicket = `${t.queue?.PreferredPrefix ?? ""}${
        t.queue?.TicketNumber ?? ""
      }`;

      return {
        id: t.id,
        ticketNumber: fullTicket || t.ticketNumber,
        serviceName: t.serviceName,
        departmentName: t.departmentName,
        createdAt: t.createdAt.toISOString(),
        position: position,
        waiting: waiting,
        status: status as
          | "waiting"
          | "called"
          | "serving"
          | "completed"
          | "no_show"
          | "canceled",
      };
    })
  );

  return NextResponse.json(enhancedTickets);
}
