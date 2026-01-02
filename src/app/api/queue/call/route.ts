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
      { status: 400 }
    );
  }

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
      { status: 404 }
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
      { status: 400 }
    );
  }

  let targetServiceId = assignedServiceIds[0];

  if (serviceid) {
    const selectedServiceId = parseInt(serviceid, 10);
    if (!assignedServiceIds.includes(selectedServiceId)) {
      return NextResponse.json(
        { status: "error", message: "Counter not assigned to this service" },
        { status: 403 }
      );
    }
    targetServiceId = selectedServiceId;
  }

  // transaction + race safety
  for (let attempt = 0; attempt < 3; attempt++) {
    const result = await prisma.$transaction(async (tx: any) => {
      // 1) Finish the CURRENTLY SERVED ticket (if any) for this service
      const currentServing = await tx.queue.findFirst({
        where: {
          ServiceID: targetServiceId,
          Called: 1,
        },
        orderBy: { CreatedDateTime: "desc" },
        select: { QueueID: true },
      });

      if (currentServing) {
        // Mark queue row as no longer called
        await tx.queue.update({
          where: { QueueID: currentServing.QueueID },
          data: { Called: 0 },
        });

        // Mark any linked student ticket as completed
        await tx.studentTicket.updateMany({
          where: { queueId: currentServing.QueueID },
          data: {
            status: "completed",
            completedAt: new Date(),
          },
        });
      }

      // 2) Find NEXT ticket to call
      const nextQueue = await tx.queue.findFirst({
        where: {
          AND: [
            {
              OR: [
                { ServiceID: targetServiceId },
                {
                  AND: [
                    { TransferredTicket: 1 },
                    { TransferredServiceID: targetServiceId },
                  ],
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
          TicketNumber: true,
          PreferredPrefix: true,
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

      // Optionally mark linked student ticket as serving
      await tx.studentTicket.updateMany({
        where: { queueId: nextQueue.QueueID },
        data: { status: "serving" },
      });

      return {
        kind: "success" as const,
        queueid: nextQueue.QueueID,
        TicketNumber: nextQueue.TicketNumber,
        Prefix: nextQueue.PreferredPrefix,
      };
    });

    if (result.kind === "success") {
      return NextResponse.json({
        status: "success",
        queueid: result.queueid,
        TicketNumber: result.TicketNumber,
        Prefix: result.Prefix,
        message: "Ticket called successfully",
      });
    }

    if (result.kind === "empty") {
      return NextResponse.json(
        { status: "empty", message: "No tickets in queue" },
        { status: 200 }
      );
    }

    // race -> retry
  }

  return NextResponse.json(
    {
      status: "retry",
      message: "Next ticket was just taken. Please try again.",
    },
    { status: 409 }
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
