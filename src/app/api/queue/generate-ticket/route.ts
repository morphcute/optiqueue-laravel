// src/app/api/queue/generate-ticket/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getManilaDayBounds } from "@/utils/time";
import crypto from "crypto";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const startTime = performance.now();

    // Parse request body
    let body: any;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { status: "error", message: "Invalid JSON in request body" },
        { status: 400 },
      );
    }

    const { serviceid, userId } = body;

    // Basic validation
    if (!serviceid) {
      return NextResponse.json(
        { status: "error", message: "Service ID (serviceid) is required" },
        { status: 400 },
      );
    }

    const serviceIdNum = parseInt(serviceid, 10);
    if (isNaN(serviceIdNum)) {
      return NextResponse.json(
        { status: "error", message: "Service ID must be a valid number" },
        { status: 400 },
      );
    }

    // userId is optional
    let userIdNum: number | null = null;
    if (userId !== undefined && userId !== null && userId !== "") {
      userIdNum = parseInt(userId, 10);
      if (isNaN(userIdNum)) {
        return NextResponse.json(
          { status: "error", message: "User ID must be a valid number" },
          { status: 400 },
        );
      }
    }

    // Get service (for DefaultNumber, Prefix, names)
    const service = await prisma.service.findUnique({
      where: { ServiceID: serviceIdNum },
      select: {
        ServiceID: true,
        Name: true,
        DefaultNumber: true,
        Prefix: true,
        departmentId: true,
        department: {
          select: { name: true },
        },
      },
    });

    if (!service) {
      return NextResponse.json(
        { status: "error", message: "Service not found" },
        { status: 404 },
      );
    }

    // Time helpers - Manila day range (returns UTC dates representing Manila midnight-to-midnight)
    const now = new Date(); // JavaScript Date is always UTC internally
    const { startOfDay, endOfDay } = getManilaDayBounds();

    // Random token for QR
    const token = crypto.randomBytes(16).toString("hex");

    // Parallel work:
    // 1) max numeric TicketNumber today for this service
    // 2) create WALK-IN customer
    // 3) current waiting count TODAY ONLY
    const [maxTicketToday, customer, waitingResult] = await Promise.all([
      prisma.queue.aggregate({
        where: {
          ServiceID: serviceIdNum,
          CreatedDateTime: {
            gte: startOfDay,
            lte: endOfDay,
          },
        },
        _max: {
          TicketNumber: true,
        },
      }),
      prisma.customer.create({
        data: {
          PhoneNumber: "WALK-IN",
        },
        select: {
          CustomerID: true,
        },
      }),
      prisma.queue.count({
        where: {
          ServiceID: serviceIdNum,
          Called: 0,
          Missed: 0,
          canceled_by_user: false,
          CreatedDateTime: {
            gte: startOfDay,
            lte: endOfDay,
          },
        },
      }),
    ]);

    // Base starting number from service (e.g. 1000)
    const baseDefault = service.DefaultNumber ?? 1000;

    // Determine next numeric ticket number
    let nextTicketNumber: number;
    if (!maxTicketToday._max.TicketNumber) {
      nextTicketNumber = baseDefault;
    } else {
      const lastTicketNum = parseInt(maxTicketToday._max.TicketNumber, 10);
      nextTicketNumber = Number.isNaN(lastTicketNum)
        ? baseDefault
        : lastTicketNum + 1;
    }

    const ticketNumberStr = String(nextTicketNumber);

    // Transaction: queue + qr_scans + optional student_tickets + user updates
    const result = await prisma.$transaction(async (tx) => {
      const queueEntry = await tx.queue.create({
        data: {
          ServiceID: serviceIdNum,
          TransferredServiceID: serviceIdNum,
          CustomerID: customer.CustomerID,
          TicketNumber: ticketNumberStr,
          Called: 0,
          PreferredPrefix: service.Prefix,
          TransferredTicket: 0,
          DefaultNumber: baseDefault,
          Missed: 0,
          token,
          CreatedDateTime: now, // Stored as UTC, represents current Manila time
          created_from: userIdNum ? "mobile" : "station",
          user_id: userIdNum,
        },
        select: {
          QueueID: true,
        },
      });

      await tx.qrScan.create({
        data: {
          token,
          scanned: false,
        },
      });

      let studentTicket: { id: number } | null = null;

      if (userIdNum) {
        studentTicket = await tx.studentTicket.create({
          data: {
            userId: userIdNum,
            queueId: queueEntry.QueueID,
            ticketNumber: ticketNumberStr,
            serviceName: service.Name,
            departmentName: service.department?.name ?? "Unknown",
            status: "waiting",
            position: waitingResult + 1,
            createdAt: now,
          },
          select: {
            id: true,
          },
        });

        await tx.user.update({
          where: { UserID: userIdNum },
          data: {
            total_queues_created: { increment: 1 },
            queue_credits: { decrement: 1 },
          },
        });
      }

      return { queueEntry, studentTicket };
    });

    const endTime = performance.now();
    console.log(
      `✅ Generated ticket #${ticketNumberStr} for ${service.Name} in ${(endTime - startTime).toFixed(0)}ms`,
    );

    const response: any = {
      status: "success",
      ticketNumber: ticketNumberStr,
      waiting: waitingResult,
      token,
      queueId: result.queueEntry.QueueID,
      serviceName: service.Name,
      departmentName: service.department?.name ?? "Unknown",
    };

    if (result.studentTicket) {
      response.studentTicketId = result.studentTicket.id;
    }

    return NextResponse.json(response, { status: 200 });
  } catch (error: any) {
    console.error("❌ ERROR generating ticket:", error);

    return NextResponse.json(
      {
        status: "error",
        message: error?.message ?? "Internal server error",
      },
      { status: 500 },
    );
  }
}