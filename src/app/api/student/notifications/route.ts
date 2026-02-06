import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findFirst({
      where: { Email: session.user.email },
      include: {
        studentTickets: {
          where: {
            status: { in: ["waiting", "called", "serving"] },
            createdAt: {
              gte: new Date(new Date().setHours(0, 0, 0, 0)) // Today only
            }
          },
          include: {
            queue: true
          }
        }
      }
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // 1. Get Unread Chat Messages
    const unreadChats = await prisma.chatMessage.count({
      where: {
        conversation: {
          studentId: user.UserID
        },
        senderType: "staff",
        isRead: false
      }
    });

    // 2. Get Queue Status Updates
    // We consider it a "notification" if the ticket is called or serving
    const activeTickets = user.studentTickets.map(ticket => ({
      id: ticket.id,
      ticketNumber: ticket.queue.TicketNumber,
      prefix: ticket.queue.PreferredPrefix,
      status: ticket.status,
      serviceName: ticket.serviceName,
      updatedAt: ticket.queue.CreatedDateTime
    }));

    const notifications = [];

    // Add chat notifications
    if (unreadChats > 0) {
      notifications.push({
        id: "chat-unread",
        type: "chat",
        title: "New Messages",
        message: `You have ${unreadChats} unread message${unreadChats > 1 ? "s" : ""} from support.`,
        link: "/student/dashboard?chat=open",
        time: new Date()
      });
    }

    // Add queue notifications
    activeTickets.forEach(ticket => {
      if (ticket.status === "called") {
        notifications.push({
          id: `ticket-${ticket.id}-called`,
          type: "queue",
          title: "Ticket Called!",
          message: `Ticket ${ticket.prefix}${ticket.ticketNumber} is now being called at ${ticket.serviceName}.`,
          link: "/student/dashboard",
          time: ticket.updatedAt,
          priority: "high"
        });
      } else if (ticket.status === "serving") {
        notifications.push({
          id: `ticket-${ticket.id}-serving`,
          type: "queue",
          title: "Now Serving",
          message: `You are being served at ${ticket.serviceName}.`,
          link: "/student/dashboard",
          time: ticket.updatedAt
        });
      }
    });

    return NextResponse.json({
      count: notifications.length,
      notifications
    });

  } catch (error) {
    console.error("Error fetching notifications:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
