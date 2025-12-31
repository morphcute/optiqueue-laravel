import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma"; // ✅ USE SHARED INSTANCE
import crypto from "crypto";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const startTime = performance.now();
    const body = await req.json();
    const { serviceid } = body;

    console.log("🎫 Generating ticket for service:", serviceid);

    if (!serviceid) {
      return NextResponse.json(
        { status: "error", message: "Service ID is required" },
        { status: 400 }
      );
    }

    const serviceIdNum = parseInt(serviceid);

    // Get service
    const service = await prisma.service.findUnique({
      where: { ServiceID: serviceIdNum },
      select: {
        ServiceID: true,
        Prefix: true,
        DefaultNumber: true,
        Name: true,
      },
    });

    if (!service) {
      return NextResponse.json(
        { status: "error", message: "Service not found" },
        { status: 404 }
      );
    }

    console.log("✅ Service:", service.Name);

    // Generate token early (crypto is fast)
    const token = crypto.randomBytes(16).toString("hex");

    // 🔥 OPTIMIZATION: Parallel operations
    // Get max number, create customer, count waiting tickets all at once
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

    console.log("✅ Customer ID:", customer.CustomerID);

    const maxNumber = maxResult._max.DefaultNumber || 0;
    const nextNumber = maxNumber > 0 ? maxNumber + 1 : parseInt(service.DefaultNumber?.toString() || "0");
    const ticketNumber = `${service.Prefix}${String(nextNumber).padStart(3, "0")}`;

    console.log("🎫 Ticket:", ticketNumber);

    // Create queue and QR scan in parallel
    const [queueEntry, qrScan] = await Promise.all([
      prisma.queue.create({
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
        },
        select: {
          QueueID: true,
        },
      }),
      prisma.qrScan.create({
        data: {
          token: token,
          scanned: false,
        },
        select: {
          id: true,
        },
      }),
    ]);

    console.log("✅ Queue created:", queueEntry.QueueID);

    const endTime = performance.now();
    console.log(`✅ SUCCESS! Generated ticket in ${(endTime - startTime).toFixed(0)}ms`);

    return NextResponse.json({
      status: "success",
      ticketNumber,
      waiting: waitingResult + 1,
      token,
      queueId: queueEntry.QueueID,
    });
  } catch (error: any) {
    console.error("❌ ERROR:", error.message);

    return NextResponse.json(
      {
        status: "error",
        message: error.message || "Database error",
      },
      { status: 500 }
    );
  }
}