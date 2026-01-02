// src/app/api/queue/generate-ticket/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const startTime = performance.now();
    
    // Parse request body
    let body;
    try {
      body = await req.json();
    } catch (e) {
      return NextResponse.json(
        { status: "error", message: "Invalid JSON in request body" },
        { status: 400 }
      );
    }

    const { serviceid, userId } = body;

    console.log("🎫 Generating ticket for service:", serviceid, "userId:", userId);

    // Validation
    if (!serviceid) {
      return NextResponse.json(
        { status: "error", message: "Service ID (serviceid) is required" },
        { status: 400 }
      );
    }

    const serviceIdNum = parseInt(serviceid);

    if (isNaN(serviceIdNum)) {
      return NextResponse.json(
        { status: "error", message: "Service ID must be a valid number" },
        { status: 400 }
      );
    }

    // Parse userId only if provided
    let userIdNum: number | null = null;
    if (userId) {
      userIdNum = parseInt(userId);
      if (isNaN(userIdNum)) {
        return NextResponse.json(
          { status: "error", message: "User ID must be a valid number" },
          { status: 400 }
        );
      }
    }

    // Get service with department
    const service = await prisma.service.findUnique({
      where: { ServiceID: serviceIdNum },
      select: {
        ServiceID: true,
        Prefix: true,
        DefaultNumber: true,
        Name: true,
        departmentId: true,
        department: {
          select: {
            name: true,
          },
        },
      },
    });

    if (!service) {
      return NextResponse.json(
        { status: "error", message: "Service not found" },
        { status: 404 }
      );
    }

    console.log("✅ Service:", service.Name);

    // Generate token
    const token = crypto.randomBytes(16).toString("hex");

    // Parallel operations for performance
    const [maxResult, customer, waitingResult] = await Promise.all([
      prisma.queue.aggregate({
        where: {
          PreferredPrefix: service.Prefix,
        },
        _max: {
          DefaultNumber: true,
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
        },
      }),
    ]);

    const maxNumber = maxResult._max.DefaultNumber || 0;
    const nextNumber =
      maxNumber > 0
        ? maxNumber + 1
        : parseInt(service.DefaultNumber?.toString() || "1");
    const ticketNumber = `${service.Prefix}${String(nextNumber).padStart(3, "0")}`;

    console.log("🎫 Ticket:", ticketNumber);

    // Create queue, QR scan, and optionally student ticket
    const result = await prisma.$transaction(async (tx) => {
      // Create queue entry
      const queueEntry = await tx.queue.create({
        data: {
          ServiceID: serviceIdNum,
          TransferredServiceID: serviceIdNum,
          CustomerID: customer.CustomerID,
          TicketNumber: ticketNumber,
          Called: 0,
          PreferredPrefix: service.Prefix,
          TransferredTicket: 0,
          DefaultNumber: nextNumber,
          Missed: 0,
          token: token,
          CreatedDateTime: new Date(),
          created_from: userIdNum ? "mobile" : "station",
          user_id: userIdNum, // Will be null if not provided
        },
        select: {
          QueueID: true,
        },
      });

      // Create QR scan
      const qrScan = await tx.qrScan.create({
        data: {
          token: token,
          scanned: false,
        },
        select: {
          id: true,
        },
      });

      let studentTicket = null;

      // Only create student ticket and update user if userId is provided
      if (userIdNum) {
        studentTicket = await tx.studentTicket.create({
          data: {
            userId: userIdNum,
            queueId: queueEntry.QueueID,
            ticketNumber: ticketNumber,
            serviceName: service.Name,
            departmentName: service.department?.name || "Unknown",
            status: "waiting",
            position: waitingResult + 1,
          },
          select: {
            id: true,
          },
        });

        // Update user's queue count
        await tx.user.update({
          where: { UserID: userIdNum },
          data: {
            total_queues_created: {
              increment: 1,
            },
            queue_credits: {
              decrement: 1,
            },
          },
        });
      }

      return { queueEntry, qrScan, studentTicket };
    });

    const endTime = performance.now();
    console.log(
      `✅ SUCCESS! Generated ticket in ${(endTime - startTime).toFixed(0)}ms`
    );

    const response: any = {
      status: "success",
      ticketNumber,
      waiting: waitingResult,
      token,
      queueId: result.queueEntry.QueueID,
      serviceName: service.Name,
      departmentName: service.department?.name || "Unknown",
    };

    // Add studentTicketId only if it was created
    if (result.studentTicket) {
      response.studentTicketId = result.studentTicket.id;
    }

    return NextResponse.json(response);
  } catch (error: any) {
    console.error("❌ ERROR:", error.message);

    return NextResponse.json(
      {
        status: "error",
        message: error.message || "Internal server error",
      },
      { status: 500 }
    );
  }
}
