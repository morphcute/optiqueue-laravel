// ========================================
// src/app/api/queue/ticket-status/route.ts
// ========================================
import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getManilaDayBounds } from "@/utils/time";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");

  if (!token) {
    return NextResponse.json(
      { status: "error", message: "Missing token." },
      { status: 400 },
    );
  }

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

  const qrScan = await prisma.qrScan.findUnique({
    where: { token },
    select: { scanned: true, scanned_at: true },
  });

  const effectiveServiceId =
    queue.TransferredTicket === 1 && queue.TransferredServiceID !== null
      ? queue.TransferredServiceID
      : queue.ServiceID;

  const { startOfDay, endOfDay } = getManilaDayBounds();

  const waitingAhead = await prisma.queue.count({
    where: {
      CreatedDateTime: {
        gte: startOfDay,
        lte: endOfDay,
        lt: queue.CreatedDateTime,
      },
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
      qrScanned: qrScan?.scanned ?? false,
      qrScannedAt: qrScan?.scanned_at ?? null,
    },
  });
}