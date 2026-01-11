// src/app/api/queue/generate-ticket/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getPhilippineTime } from "@/lib/timezone";
import { getTodayPhilippineRange } from "@/lib/day-range";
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

    // Time helpers (PH day range)
    const philippineNow = getPhilippineTime();
    const { start, end } = getTodayPhilippineRange();

    // Random token for QR
    const token = crypto.randomBytes(16).toString("hex");

    // Base starting number from service (e.g. 1000)
    const baseDefault = service.DefaultNumber ?? 1000;

    // ✅ FIX: Use a single transaction with row-level locking
    const result = await prisma.$transaction(async (tx) => {
      // Step 1: Get max ticket with FOR UPDATE lock (prevents race conditions)
      const maxTicketToday = await tx.$queryRaw<Array<{ max_ticket: string | null }>>`
        SELECT MAX(CAST("TicketNumber" AS INTEGER)) as max_ticket
        FROM "Queue"
        WHERE "ServiceID" = ${serviceIdNum}
          AND "CreatedDateTime" >= ${start}
          AND "CreatedDateTime" <= ${end}
        FOR UPDATE
      `;

      const lastTicketNum = maxTicketToday[0]?.max_ticket;
      const nextTicketNumber = lastTicketNum ? parseInt(lastTicketNum, 10) + 1 : baseDefault;
      const ticketNumberStr = String(nextTicketNumber);

      // Step 2: Count waiting tickets TODAY ONLY (for position)
      const waitingResult = await tx.queue.count({
        where: {
          ServiceID: serviceIdNum,
          Called: 0,
          Missed: 0,
          canceled_by_user: false,
          CreatedDateTime: {
            gte: start,
            lte: end,
          },
        },
      });

      // Step 3: Create WALK-IN customer
      const customer = await tx.customer.create({
        data: {
          PhoneNumber: "WALK-IN",
        },
        select: {
          CustomerID: true,
        },
      });

      // Step 4: Create queue entry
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
          CreatedDateTime: philippineNow,
          created_from: userIdNum ? "mobile" : "station",
          user_id: userIdNum,
        },
        select: {
          QueueID: true,
        },
      });

      // Step 5: Create QR scan record
      await tx.qrScan.create({
        data: {
          token,
          scanned: false,
        },
      });

      // Step 6: Handle student ticket if userId provided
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
            createdAt: philippineNow,
          },
          select: {
            id: true,
          },
        });

        // Update user stats
        await tx.user.update({
          where: { UserID: userIdNum },
          data: {
            total_queues_created: { increment: 1 },
            queue_credits: { decrement: 1 },
          },
        });
      }

      return { queueEntry, studentTicket, waitingResult, ticketNumberStr };
    }, {
      maxWait: 10000, // 10 seconds max wait for transaction
      timeout: 20000, // 20 seconds timeout
      isolationLevel: 'Serializable', // ✅ Strongest isolation level
    });

    const endTime = performance.now();
    console.log(
      `✅ SUCCESS! Generated ticket #${result.ticketNumberStr} for service ${service.Name} in ${(endTime - startTime).toFixed(0)}ms`,
    );

    const response: any = {
      status: "success",
      ticketNumber: result.ticketNumberStr,
      waiting: result.waitingResult,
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