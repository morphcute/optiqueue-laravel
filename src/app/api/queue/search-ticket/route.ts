// ========================================
// src/app/api/queue/search-ticket/route.ts
// ========================================
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getManilaDayBounds } from "@/utils/time";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl;
    const ticket = searchParams.get("ticket");

    if (!ticket) {
      return NextResponse.json(
        { status: "error", message: "Missing ticket parameter" },
        { status: 400 },
      );
    }

    const match = ticket.match(/^([A-Za-z]+)(\d+)$/);
    if (!match) {
      return NextResponse.json(
        { status: "error", message: "Invalid ticket format" },
        { status: 400 },
      );
    }

    const [, prefix, numericPart] = match;

    const { startOfDay, endOfDay } = getManilaDayBounds();

    const queue = await prisma.queue.findFirst({
      where: {
        TicketNumber: numericPart,
        PreferredPrefix: prefix,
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
        { status: 404 },
      );
    }

    const fullTicketNumber = `${queue.PreferredPrefix ?? ""}${
      queue.TicketNumber
    }`;

    const effectiveServiceId =
      queue.TransferredTicket === 1 && queue.TransferredServiceID !== null
        ? queue.TransferredServiceID
        : queue.ServiceID;

    return NextResponse.json({
      status: "success",
      ticket: {
        QueueID: queue.QueueID,
        TicketNumber: fullTicketNumber,
        ServiceID: queue.ServiceID,
        EffectiveServiceID: effectiveServiceId,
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
      { status: 500 },
    );
  }
}