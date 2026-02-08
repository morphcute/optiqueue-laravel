// ========================================
// 1. FULL CODE: src/app/api/queue/call/route.ts
// ========================================
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getManilaDayBounds } from "@/utils/time";
import { logAction } from "@/lib/logger";

export const dynamic = "force-dynamic";

// Cache frequently accessed data
const serviceCache = new Map<number, { assignedServices: number[]; timestamp: number }>();
const CACHE_TTL = 5000; // 5 seconds

async function getCounterServices(counterid: number): Promise<number[]> {
  const cached = serviceCache.get(counterid);
  const now = Date.now();

  if (cached && (now - cached.timestamp) < CACHE_TTL) {
    return cached.assignedServices;
  }

  const counter = await prisma.counter.findUnique({
    where: { CountersID: counterid },
    select: {
      AssignedService: true,
      AssignedService1: true,
      AssignedService2: true,
      AssignedService3: true,
      AssignedService4: true,
    },
  });

  if (!counter) {
    throw new Error("Counter not found");
  }

  const assignedServiceIds: number[] = [
    counter.AssignedService,
    counter.AssignedService1,
    counter.AssignedService2,
    counter.AssignedService3,
    counter.AssignedService4,
  ].filter((id) => typeof id === "number" && id > 0);

  serviceCache.set(counterid, { assignedServices: assignedServiceIds, timestamp: now });

  return assignedServiceIds;
}

async function callNextFromParams(params: {
  usersID: number;
  counterid: number;
  serviceid?: string | null;
}) {
  const startTime = Date.now();
  const { usersID, counterid, serviceid } = params;

  if (!usersID || !counterid) {
    return NextResponse.json(
      { status: "error", message: "Missing required parameters" },
      { status: 400 },
    );
  }

  try {
    // Get Manila timezone range (returns UTC dates representing Manila day)
    const { startOfDay, endOfDay } = getManilaDayBounds();

    // Use cached services
    const assignedServiceIds = await getCounterServices(counterid);

    if (assignedServiceIds.length === 0) {
      return NextResponse.json(
        { status: "error", message: "Counter has no assigned services" },
        { status: 400 },
      );
    }

    // Determine target service
    let targetServiceId: number | null = null;

    if (serviceid) {
      const selectedServiceId = parseInt(serviceid, 10);
      if (!assignedServiceIds.includes(selectedServiceId)) {
        return NextResponse.json(
          { status: "error", message: "Counter not assigned to this service" },
          { status: 403 },
        );
      }
      targetServiceId = selectedServiceId;
    }

    // Single transaction with optimized query
    const result = await prisma.$transaction(
      async (tx) => {
        const whereClause: any = {
          CreatedDateTime: {
            gte: startOfDay,
            lt: endOfDay,
          },
          Called: 0,
          Missed: 0,
          canceled_by_user: false,
        };

        if (targetServiceId) {
          whereClause.OR = [
            {
              TransferredTicket: 0,
              ServiceID: targetServiceId,
            },
            {
              TransferredTicket: 1,
              TransferredServiceID: targetServiceId,
            },
          ];
        } else {
          whereClause.OR = [
            {
              TransferredTicket: 0,
              ServiceID: { in: assignedServiceIds },
            },
            {
              TransferredTicket: 1,
              TransferredServiceID: { in: assignedServiceIds },
            },
          ];
        }

        const nextQueue = await tx.queue.findFirst({
          where: whereClause,
          orderBy: { QueueID: "asc" },
          select: {
            QueueID: true,
            TicketNumber: true,
            PreferredPrefix: true,
            ServiceID: true,
            TransferredTicket: true,
            TransferredServiceID: true,
          },
        });

        if (!nextQueue) {
          return { kind: "empty" as const };
        }

        const updated = await tx.queue.updateMany({
          where: {
            QueueID: nextQueue.QueueID,
            Called: 0,
          },
          data: {
            Called: 1,
          },
        });

        if (updated.count !== 1) {
          return { kind: "race" as const };
        }

        await tx.call.create({
          data: {
            QueueID: nextQueue.QueueID,
            CountersID: counterid,
            UsersID: usersID,
            CalledDateTime: new Date(),
          },
          select: { CallID: true },
        });

        // ✅ NEW: Update student_tickets status to "called"
        await tx.studentTicket.updateMany({
          where: { queueId: nextQueue.QueueID },
          data: {
            status: "called",
          },
        });

        const fullTicket = `${nextQueue.PreferredPrefix ?? ""}${nextQueue.TicketNumber}`;

        // Log the action (Fire and forget, but inside transaction might be risky if we want speed, better outside)
        // Actually, we can't log inside the transaction if we want to catch errors separately or not block.
        // We'll return the data needed to log outside.

        const effectiveServiceId =
          nextQueue.TransferredTicket === 1 && nextQueue.TransferredServiceID !== null
            ? nextQueue.TransferredServiceID
            : nextQueue.ServiceID;

        return {
          kind: "success" as const,
          queueid: nextQueue.QueueID,
          TicketNumber: nextQueue.TicketNumber,
          Prefix: nextQueue.PreferredPrefix,
          FullTicketNumber: fullTicket,
          EffectiveServiceID: effectiveServiceId,
        };
      },
      {
        maxWait: 5000,
        timeout: 10000,
        isolationLevel: "ReadCommitted",
      }
    );

    const duration = Date.now() - startTime;
    console.log(`[PERFORMANCE] Call ticket took ${duration}ms`);

    if (result.kind === "success") {
      // Log successful call
      logAction(usersID, "CALL_TICKET", {
        queueId: result.queueid,
        ticket: result.FullTicketNumber,
        counterId: counterid,
      });

      return NextResponse.json(
        {
          status: "success",
          queueid: result.queueid,
          TicketNumber: result.TicketNumber,
          Prefix: result.Prefix,
          FullTicketNumber: result.FullTicketNumber,
          EffectiveServiceID: result.EffectiveServiceID,
          message: "Ticket called successfully",
          _perf: duration,
        },
        {
          headers: {
            "Cache-Control": "no-store, no-cache, must-revalidate",
          },
        }
      );
    }

    if (result.kind === "empty") {
      return NextResponse.json(
        { status: "empty", message: "No tickets in queue" },
        { status: 200 }
      );
    }

    if (result.kind === "race") {
      return NextResponse.json(
        {
          status: "retry",
          message: "Ticket was just called by another counter. Please try again.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { status: "error", message: "Unknown error occurred" },
      { status: 500 }
    );
  } catch (error: any) {
    const duration = Date.now() - startTime;
    console.error(`[ERROR] Call ticket failed after ${duration}ms:`, error);

    if (error.message === "Counter not found") {
      return NextResponse.json(
        { status: "error", message: "Counter not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        status: "error",
        message: "Failed to call ticket",
        details: process.env.NODE_ENV === "development" ? error.message : undefined,
      },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const usersID = parseInt(searchParams.get("usersID") || "0", 10);
    const counterid = parseInt(searchParams.get("counterid") || "0", 10);
    const serviceid = searchParams.get("serviceid");

    return await callNextFromParams({ usersID, counterid, serviceid });
  } catch (error) {
    console.error("Error calling ticket:", error);
    return NextResponse.json(
      { status: "error", message: "Failed to call ticket" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({} as any));

    const usersID = parseInt(String(body.usersID ?? "0"), 10);
    const counterid = parseInt(String(body.counterid ?? "0"), 10);
    const serviceid =
      body.serviceid !== undefined && body.serviceid !== null
        ? String(body.serviceid)
        : null;

    return await callNextFromParams({ usersID, counterid, serviceid });
  } catch (error) {
    console.error("Error calling ticket:", error);
    return NextResponse.json(
      { status: "error", message: "Failed to call ticket" },
      { status: 500 }
    );
  }
}