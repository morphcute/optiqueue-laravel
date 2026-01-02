import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");

  if (!token) {
    return NextResponse.json(
      { status: "error", message: "Missing token." },
      { status: 400 },
    );
  }

  // Find ticket by token
  const queue = await prisma.queue.findUnique({
    where: { token },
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
      { status: "error", message: "Ticket not found." },
      { status: 404 },
    );
  }

  // Also load QR scan status for this token
  const qrScan = await prisma.qrScan.findUnique({
    where: { token },
    select: { scanned: true, scanned_at: true },
  });

  // Effective service: original vs transferred
  const effectiveServiceId =
    queue.TransferredTicket === 1 && queue.TransferredServiceID !== null
      ? queue.TransferredServiceID
      : queue.ServiceID;

  // waitingAhead = count of active tickets created earlier in the same *effective* service
  const waitingAhead = await prisma.queue.count({
    where: {
      CreatedDateTime: { lt: queue.CreatedDateTime },
      Called: 0,
      Missed: 0,
      canceled_by_user: false,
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

  const fullTicketNumber = `${queue.PreferredPrefix ?? ""}${queue.TicketNumber}`;

  return NextResponse.json({
    status: "success",
    ticket: {
      QueueID: queue.QueueID,
      TicketNumber: fullTicketNumber,
      ServiceName: queue.service.Name,
      DepartmentName: queue.service.department.name,
      Called: queue.Called,
      Missed: queue.Missed,
      canceled_by_user: queue.canceled_by_user,
      CreatedDateTime: queue.CreatedDateTime.toISOString(),
      waitingAhead,
      // NEW: QR scan info
      qrScanned: qrScan?.scanned ?? false,
      qrScannedAt: qrScan?.scanned_at ?? null,
    },
  });
}
