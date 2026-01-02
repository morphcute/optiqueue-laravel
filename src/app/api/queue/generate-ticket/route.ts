// src/app/api/queue/generate-ticket/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { serviceid, userId } = body as { serviceid: number; userId: number };

    if (!serviceid || !userId) {
      return NextResponse.json(
        { status: "error", message: "Missing serviceid or userId" },
        { status: 400 },
      );
    }

    // Load service + department
    const service = await prisma.service.findUnique({
      where: { ServiceID: serviceid },
      include: { department: true },
    });

    if (!service) {
      return NextResponse.json(
        { status: "error", message: "Service not found" },
        { status: 404 },
      );
    }

    // Check user + credits + suspension
    const user = await prisma.user.findUnique({
      where: { UserID: userId },
      select: {
        queue_credits: true,
        is_suspended: true,
        suspended_until: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { status: "error", message: "User not found" },
        { status: 404 },
      );
    }

    if (user.is_suspended && user.suspended_until && user.suspended_until > new Date()) {
      return NextResponse.json(
        { status: "error", message: "Account is suspended" },
        { status: 403 },
      );
    }

    if (user.queue_credits <= 0) {
      return NextResponse.json(
        { status: "error", message: "No queue credits available" },
        { status: 403 },
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      // Create a customer record for virtual student queues
      const customer = await tx.customer.create({
        data: {
          PhoneNumber: "virtual", // or student_id / email if you prefer
        },
      });

      // Determine next number for this service
      const lastQueue = await tx.queue.findFirst({
        where: { ServiceID: serviceid },
        orderBy: { QueueID: "desc" },
        select: { DefaultNumber: true },
      });

      const nextNumber =
        (lastQueue?.DefaultNumber ?? service.DefaultNumber ?? 0) + 1;

      const ticketNumber = `${service.Prefix}${String(nextNumber).padStart(
        3,
        "0",
      )}`;

      // Create queue record
      const queue = await tx.queue.create({
        data: {
          ServiceID: serviceid,
          TransferredServiceID: serviceid,
          CustomerID: customer.CustomerID,
          TicketNumber: ticketNumber,
          PreferredPrefix: service.Prefix,
          TransferredTicket: 0,
          DefaultNumber: nextNumber,
          token: crypto.randomUUID(),
          user_id: userId,
          created_from: "student_portal",
        },
      });

      // Waiting count for this service
      const waitingCount = await tx.queue.count({
        where: {
          ServiceID: serviceid,
          Missed: 0,
          Called: 0,
        },
      });

      // Decrement credits and increment total_queues_created
      await tx.user.update({
        where: { UserID: userId },
        data: {
          queue_credits: { decrement: 1 },
          total_queues_created: { increment: 1 },
        },
      });

      // Save ticket snapshot for student
      await tx.studentTicket.create({
        data: {
          userId,
          queueId: queue.QueueID,
          ticketNumber,
          serviceName: service.Name,
          departmentName: service.department.name,
          position: waitingCount,
          status: "waiting",
        },
      });

      return { queue, ticketNumber, waitingCount };
    });

    return NextResponse.json({
      status: "success",
      ticketNumber: result.ticketNumber,
      queueId: result.queue.QueueID,
      waiting: result.waitingCount,
      message: "Ticket generated successfully",
    });
  } catch (error) {
    console.error("Error generating ticket:", error);
    return NextResponse.json(
      { status: "error", message: "Failed to generate ticket" },
      { status: 500 },
    );
  }
}
