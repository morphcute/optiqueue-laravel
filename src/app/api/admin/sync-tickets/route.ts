// ========================================
// 2. AUTO-SYNC ENDPOINT: src/app/api/admin/sync-tickets/route.ts
// This runs automatically on Vercel via cron
// ========================================
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// This endpoint syncs ticket statuses
export async function GET(req: NextRequest) {
  try {
    // Verify the request is from Vercel Cron or has auth
    const authHeader = req.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET || "your-secret-key";
    
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    console.log("🔄 Starting automatic ticket sync...");
    const startTime = Date.now();

    // 1. Fix tickets with completedAt but wrong status
    const fixedCompleted = await prisma.studentTicket.updateMany({
      where: {
        completedAt: { not: null },
        status: { notIn: ["completed", "no_show", "canceled"] },
      },
      data: {
        status: "completed",
      },
    });

    // 2. Sync no_show tickets from queue table
    const noShowQueues = await prisma.queue.findMany({
      where: {
        OR: [
          { Missed: 1 },
          { was_no_show: true },
        ],
      },
      select: { QueueID: true },
    });

    let noShowCount = 0;
    for (const queue of noShowQueues) {
      const updated = await prisma.studentTicket.updateMany({
        where: {
          queueId: queue.QueueID,
          status: { not: "no_show" },
        },
        data: {
          status: "no_show",
          completedAt: new Date(),
        },
      });
      noShowCount += updated.count;
    }

    // 3. Find "serving" tickets that should be "completed"
    const servingTickets = await prisma.studentTicket.findMany({
      where: {
        status: "serving",
        completedAt: null,
      },
      include: {
        queue: {
          select: {
            QueueID: true,
            ServiceID: true,
            TransferredServiceID: true,
            TransferredTicket: true,
            CreatedDateTime: true,
            Called: true,
          },
        },
      },
    });

    let outdatedServingCount = 0;
    for (const ticket of servingTickets) {
      if (!ticket.queue) continue;

      const effectiveServiceId = 
        ticket.queue.TransferredTicket === 1 && ticket.queue.TransferredServiceID
          ? ticket.queue.TransferredServiceID
          : ticket.queue.ServiceID;

      // Check if there's a newer ticket that was called for the same service
      const newerCalled = await prisma.queue.findFirst({
        where: {
          CreatedDateTime: { gt: ticket.queue.CreatedDateTime },
          Called: 1,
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

      if (newerCalled) {
        await prisma.studentTicket.update({
          where: { id: ticket.id },
          data: {
            status: "completed",
            completedAt: new Date(),
          },
        });
        outdatedServingCount++;
      }
    }

    const duration = Date.now() - startTime;

    console.log(`✅ Sync complete in ${duration}ms`);
    console.log(`   - Fixed ${fixedCompleted.count} completed tickets`);
    console.log(`   - Fixed ${noShowCount} no-show tickets`);
    console.log(`   - Fixed ${outdatedServingCount} outdated serving tickets`);

    return NextResponse.json({
      success: true,
      duration,
      results: {
        fixedCompleted: fixedCompleted.count,
        fixedNoShow: noShowCount,
        fixedOutdatedServing: outdatedServingCount,
        totalFixed: fixedCompleted.count + noShowCount + outdatedServingCount,
      },
    });
  } catch (error: any) {
    console.error("❌ Sync failed:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 }
    );
  }
}
