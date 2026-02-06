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
