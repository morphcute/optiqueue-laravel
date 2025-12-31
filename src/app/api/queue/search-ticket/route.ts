// src/app/api/queue/search-ticket/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma"; // ✅ USE SHARED INSTANCE

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl;
    const ticket = searchParams.get("ticket"); // full ticket, e.g. PAY024

    if (!ticket) {
      return NextResponse.json(
        { status: "error", message: "Missing ticket parameter" },
        { status: 400 }
      );
    }

    // Today range in DB time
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

    // Find the queue row for today's date
    const queue = await prisma.queue.findFirst({
      where: {
        TicketNumber: ticket,         // already prefix + number
        CreatedDateTime: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
      include: {
        service: {
          include: {
            department: true,
          },
        },
      },
    });

    if (!queue) {
      return NextResponse.json(
        {
          status: "error",
          message: "Ticket not found for today",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      status: "success",
      ticket: {
        QueueID: queue.QueueID,
        TicketNumber: queue.TicketNumber,
        ServiceID: queue.ServiceID,
        ServiceName: queue.service.Name,
        DepartmentName: queue.service.department.name,
        Called: queue.Called,
        Missed: queue.Missed,
        TransferredServiceID: queue.TransferredServiceID,
        TransferredTicket: queue.TransferredTicket,
        CreatedDateTime: queue.CreatedDateTime.toISOString(),
      },
    });
  } catch (error) {
    console.error("Error searching ticket:", error);
    return NextResponse.json(
      { status: "error", message: "Failed to search ticket" },
      { status: 500 }
    );
  }
}