import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma"; // ✅ USE SHARED INSTANCE

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { prefix, ticketNumber, targetServiceID } = body;

    if (!prefix || !ticketNumber || !targetServiceID) {
      return NextResponse.json(
        { status: "error", message: "Missing required parameters" },
        { status: 400 }
      );
    }

    const fullTicket = `${prefix}${ticketNumber}`;

    // Find the queue
    const queue = await prisma.queue.findFirst({
      where: {
        TicketNumber: fullTicket,
        Called: 1,
        Missed: 0,
      },
    });

    if (!queue) {
      return NextResponse.json(
        { status: "error", message: "Ticket not found or already processed" },
        { status: 404 }
      );
    }

    const targetServiceIDNumber = parseInt(targetServiceID);

    // ✅ Get the original service prefix before transferring
    const originalService = await prisma.service.findUnique({
      where: { ServiceID: queue.ServiceID },
    });

    // ✅ Transfer to new service - UPDATE BOTH ServiceID and TransferredServiceID
    await prisma.queue.update({
      where: { QueueID: queue.QueueID },
      data: {
        ServiceID: targetServiceIDNumber,        // ✅ UPDATE THE SERVICE
        TransferredServiceID: targetServiceIDNumber,
        TransferredTicket: 1,
        PreferredPrefix: originalService?.Prefix || queue.PreferredPrefix, // ✅ KEEP ORIGINAL PREFIX
        Called: 0, // Reset to appear in new service queue
      },
    });

    console.log(
      `Ticket ${fullTicket} transferred from Service ${queue.ServiceID} to Service ${targetServiceIDNumber}`
    );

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
      { status: 500 }
    );
  }
}