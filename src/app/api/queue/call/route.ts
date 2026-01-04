import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

async function callNextFromParams(params: {
  usersID: number;
  counterid: number;
  serviceid?: string | null;
}) {
  const { usersID, counterid, serviceid } = params;

  if (!usersID || !counterid) {
    return NextResponse.json(
      { status: "error", message: "Missing required parameters" },
      { status: 400 },
    );
  }

  // 🔹 compute today's time window
  const now = new Date();
  const startOfDay = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );
  const endOfDay = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
  );

  // 1) Load counter and all assigned services
  const counter = await prisma.counter.findUnique({
    where: { CountersID: counterid },
    select: {
      CountersID: true,
      AssignedService: true,
      AssignedService1: true,
      AssignedService2: true,
      AssignedService3: true,
      AssignedService4: true,
    },
  });

  if (!counter) {
    return NextResponse.json(
      { status: "error", message: "Counter not found" },
      { status: 404 },
    );
  }

  const assignedServiceIds: number[] = [
    counter.AssignedService,
    counter.AssignedService1,
    counter.AssignedService2,
    counter.AssignedService3,
    counter.AssignedService4,
  ].filter((id) => typeof id === "number" && id > 0);

  if (assignedServiceIds.length === 0) {
    return NextResponse.json(
      { status: "error", message: "Counter has no assigned services" },
      { status: 400 },
    );
  }

  // 2) Determine the target service filter
  let targetServiceId: number | null = null;

  if (serviceid) {
    const selectedServiceId = parseInt(serviceid, 10);
    if (!assignedServiceIds.includes(selectedServiceId)) {
      // cannot call a service this counter is not assigned to
      return NextResponse.json(
        { status: "error", message: "Counter not assigned to this service" },
        { status: 403 },
      );
    }
    targetServiceId = selectedServiceId;
  }

  // transaction + race safety
  for (let attempt = 0; attempt < 3; attempt++) {
    const result = await prisma.$transaction(async (tx) => {
      const nextQueue = await tx.queue.findFirst({
        where: {
          AND: [
            // 🔹 restrict to tickets created today only
            {
              CreatedDateTime: {
                gte: startOfDay,
                lt: endOfDay,
              },
            },
            // service routing:
            targetServiceId
              ? {
                  OR: [
                    // non-transferred ticket of that service
                    {
                      TransferredTicket: 0,
                      ServiceID: targetServiceId,
                    },
                    // transferred ticket whose new owner is that service
                    {
                      TransferredTicket: 1,
                      TransferredServiceID: targetServiceId,
                    },
                  ],
                }
              : {
                  OR: [
                    // non-transferred tickets whose ServiceID is allowed
                    {
                      TransferredTicket: 0,
                      ServiceID: { in: assignedServiceIds },
                    },
                    // transferred tickets whose TransferredServiceID is allowed
                    {
                      TransferredTicket: 1,
                      TransferredServiceID: { in: assignedServiceIds },
                    },
                  ],
                },
            { Called: 0 },
            { Missed: 0 },
            { canceled_by_user: false },
          ],
        },
        orderBy: { QueueID: "asc" },
        select: {
          QueueID: true,
          TicketNumber: true,      // numeric string, e.g. "1001"
          PreferredPrefix: true,   // e.g. "ENR"
          ServiceID: true,
          TransferredTicket: true,
          TransferredServiceID: true,
        },
      });

      if (!nextQueue) return { kind: "empty" as const };

      const updated = await tx.queue.updateMany({
        where: { QueueID: nextQueue.QueueID, Called: 0 },
        data: { Called: 1 },
      });

      if (updated.count !== 1) return { kind: "race" as const };

      await tx.call.create({
        data: {
          QueueID: nextQueue.QueueID,
          CountersID: counterid,
          UsersID: usersID,
          CalledDateTime: new Date(),
        },
        select: { CallID: true },
      });

      const fullTicket = `${nextQueue.PreferredPrefix ?? ""}${
        nextQueue.TicketNumber
      }`;

      const effectiveServiceId =
        nextQueue.TransferredTicket === 1 &&
        nextQueue.TransferredServiceID !== null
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
    });

    if (result.kind === "success") {
      return NextResponse.json({
        status: "success",
        queueid: result.queueid,
        TicketNumber: result.TicketNumber,          // numeric part
        Prefix: result.Prefix,                      // prefix
        FullTicketNumber: result.FullTicketNumber,  // e.g. "ENR1001"
        EffectiveServiceID: result.EffectiveServiceID,
        message: "Ticket called successfully",
      });
    }

    if (result.kind === "empty") {
      return NextResponse.json(
        { status: "empty", message: "No tickets in queue" },
        { status: 200 },
      );
    }

    // race -> retry
  }

  return NextResponse.json(
    {
      status: "retry",
      message: "Next ticket was just taken. Please try again.",
    },
    { status: 409 },
  );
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
      { status: 500 },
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
      { status: 500 },
    );
  }
}
