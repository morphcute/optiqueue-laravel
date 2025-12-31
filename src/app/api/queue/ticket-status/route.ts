import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma"; // ✅ USE SHARED INSTANCE

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token"); // [web:50]

  if (!token) {
    return NextResponse.json(
      { status: "error", message: "Missing token." },
      { status: 400 }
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
      { status: 404 }
    );
  }

  // waitingAhead = count of "active" tickets created earlier in the same service
  // Active = not called, not missed, not canceled
  const waitingAhead = await prisma.queue.count({
    where: {
      ServiceID: queue.ServiceID,
      CreatedDateTime: { lt: queue.CreatedDateTime },
      Called: 0,
      Missed: 0,
      canceled_by_user: false,
    },
  });

  return NextResponse.json({
    status: "success",
    ticket: {
      QueueID: queue.QueueID,
      TicketNumber: queue.TicketNumber,
      ServiceName: queue.service.Name,
      DepartmentName: queue.service.department.name,
      Called: queue.Called,
      Missed: queue.Missed,
      canceled_by_user: queue.canceled_by_user,
      CreatedDateTime: queue.CreatedDateTime.toISOString(),
      waitingAhead,
    },
  });
}