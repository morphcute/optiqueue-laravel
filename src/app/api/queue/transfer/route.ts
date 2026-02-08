// src/app/api/queue/transfer/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma"; // ✅ USE SHARED INSTANCE
import { logAction } from "@/lib/logger";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { prefix, ticketNumber, targetServiceID } = body;

    if (!prefix || !ticketNumber || !targetServiceID) {
      return NextResponse.json(
        { status: "error", message: "Missing required parameters" },
        { status: 400 },
      );
    }

    const targetServiceIDNumber = parseInt(targetServiceID, 10);
    if (isNaN(targetServiceIDNumber)) {
      return NextResponse.json(
        { status: "error", message: "Invalid target service ID" },
        { status: 400 },
      );
    }

    // TicketNumber is numeric-only in the DB; prefix is stored in PreferredPrefix
    const numericTicket = String(ticketNumber).replace(/\D/g, "");

    // Find the queue row for this prefixed ticket
    const queue = await prisma.queue.findFirst({
      where: {
        TicketNumber: numericTicket, // e.g. "1001"
        PreferredPrefix: prefix,     // e.g. "ENR"
        Called: 1,
        Missed: 0,
      },
    });

    if (!queue) {
      return NextResponse.json(
        {
          status: "error",
          message: "Ticket not found or already processed",
        },
        { status: 404 },
      );
    }

    // Get original service (for original prefix safety, if needed)
    const originalService = await prisma.service.findUnique({
      where: { ServiceID: queue.ServiceID },
    });

    await prisma.queue.update({
      where: { QueueID: queue.QueueID },
      data: {
        // ✅ KEEP original ServiceID unchanged (e.g. 1)
        TransferredServiceID: targetServiceIDNumber, // ✅ New service (e.g. 2)
        TransferredTicket: 1,                        // ✅ Mark as transferred
        PreferredPrefix:
          originalService?.Prefix || queue.PreferredPrefix || prefix,
        Called: 0, // Back to waiting state in target service queue
      },
    });

    const fullTicket = `${prefix}${numericTicket}`;
    console.log(
      `Ticket ${fullTicket} transferred from Service ${queue.ServiceID} to Service ${targetServiceIDNumber}`,
    );

    // Log the transfer
    // Note: We don't have userId here in the body, but it's usually the logged-in user who does this.
    // Ideally we should pass userId from frontend or get it from session.
    // For now, we'll log it without a specific userId if not available, or we need to update the request to send it.
    // Since logAction requires userId, let's see if we can get it or if we should skip/use a system ID.
    // We'll skip userId for now or use 0 if permitted, but let's check if the request body has userId.
    
    // Actually, let's check if the body has userId, typically passed in admin requests.
    const { userId } = body;
    if (userId) {
       logAction(Number(userId), "TRANSFER_TICKET", { 
         ticket: fullTicket, 
         fromService: queue.ServiceID, 
         toService: targetServiceIDNumber 
       });
    }

    return NextResponse.json({
      status: "success",
      message: "Ticket transferred successfully",
    });
  } catch (error) {
    console.error("Error transferring ticket:", error);

    if (error instanceof Error) {
      console.error("Error message:", error.message);
      console.error("Error stack:", error.stack);
    }

    return NextResponse.json(
      { status: "error", message: "Failed to transfer ticket" },
      { status: 500 },
    );
  }
}
