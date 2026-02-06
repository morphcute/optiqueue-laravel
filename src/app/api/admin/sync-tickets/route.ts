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
    // We only auto-complete if the SAME counter has called a newer ticket.
    const servingTickets = await prisma.studentTicket.findMany({
      where: {
        status: "serving",
        completedAt: null,
      },
      include: {
        queue: {
          include: {
            calls: {
              orderBy: { CalledDateTime: 'desc' },
              take: 1
            }
          }
        },
      },
    });

    let outdatedServingCount = 0;
    for (const ticket of servingTickets) {
      if (!ticket.queue || ticket.queue.calls.length === 0) continue;

      const lastCall = ticket.queue.calls[0];
      const counterId = lastCall.CountersID;

      // Check if this SPECIFIC counter has called a newer ticket since then
      const newerCallBySameCounter = await prisma.call.findFirst({
        where: {
          CountersID: counterId,
          CalledDateTime: { gt: lastCall.CalledDateTime }
        }
      });

      if (newerCallBySameCounter) {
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
