// ========================================
// 5. ONE-TIME MANUAL SYNC: scripts/sync-tickets.ts
// ⚠️ RUN THIS SCRIPT ONLY ONCE - Before your first deployment
// After running once, the Vercel cron job handles everything automatically
// ========================================
import { prisma } from "@/lib/prisma";

async function syncTicketStatuses() {
  console.log("🔄 Starting one-time ticket status sync...");

  try {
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
    console.log(`✅ Fixed ${fixedCompleted.count} completed tickets`);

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
    console.log(`✅ Fixed ${noShowCount} no-show tickets`);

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
    console.log(`✅ Fixed ${outdatedServingCount} outdated serving tickets`);

    console.log("\n✨ Sync complete!");
    console.log(`Total fixed: ${fixedCompleted.count + noShowCount + outdatedServingCount}`);
  } catch (error) {
    console.error("❌ Sync failed:", error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

syncTicketStatuses()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
