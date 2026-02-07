// src/app/api/student/ticket-status/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { updateTicketStatus } from "@/lib/queue-status";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const ticketIdParam = searchParams.get("ticketId");
    const ticketIdsParam = searchParams.get("ticketIds");

    if (!ticketIdParam && !ticketIdsParam) {
      return NextResponse.json(
        { status: "error", message: "ticketId or ticketIds is required" },
        { status: 400 },
      );
    }

    // Handle single ticket request (Detailed view for dialog)
    if (ticketIdParam && !ticketIdsParam) {
      const ticketId = Number(ticketIdParam);
      
      // 1. Get the ticket first to check existence and basic info
      const ticket = await prisma.studentTicket.findUnique({
        where: { id: ticketId },
        include: {
          queue: true
        }
      });

      if (!ticket) {
        return NextResponse.json(
          { status: "error", message: "Ticket not found" },
          { status: 404 }
        );
      }

      // 2. Update status and get dynamic waiting count
      const statusResult = await updateTicketStatus(ticketId);
      
      // 3. Get total waiting count for this queue/service
      const totalWaiting = await prisma.studentTicket.count({
        where: {
          queueId: ticket.queueId,
          status: "waiting",
          createdAt: {
            gte: new Date(new Date().setHours(0, 0, 0, 0)) // Only today's tickets
          }
        }
      });

      // 4. Construct response matching TicketStatus interface in frontend
      return NextResponse.json({
        status: "success",
        ticketId: ticket.id,
        ticketNumber: ticket.ticketNumber,
        departmentName: ticket.departmentName,
        serviceName: ticket.serviceName,
        totalWaiting: totalWaiting,
        position: ticket.position, // Initial position
        waitingAhead: statusResult?.waiting ?? 0, // Current people ahead
        createdAt: ticket.createdAt.toISOString(),
        ticketStatus: statusResult?.status ?? ticket.status,
      });
    }

    // Handle bulk request (Simplified view for lists)
    const ticketIds = ticketIdsParam
      ? ticketIdsParam.split(",").map(Number)
      : [Number(ticketIdParam)];

    // Process each ticket
    const results = await Promise.all(
      ticketIds.map(async (id) => {
        try {
          const result = await updateTicketStatus(id);
          if (!result) return null;
          
          return {
            ticketId: id,
            ticketStatus: result.status,
            waiting: result.waiting,
          };
        } catch (e) {
          console.error(`Error updating ticket ${id}:`, e);
          return null;
        }
      })
    );

    const validResults = results.filter((r) => r !== null);

    return NextResponse.json({
      status: "success",
      results: validResults,
    });
  } catch (error) {
    console.error("Error in ticket-status API:", error);
    return NextResponse.json(
      { status: "error", message: "Internal server error" },
      { status: 500 },
    );
  }
}
