// netlify/functions/reset-credits.ts
import { schedule } from "@netlify/functions";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// Runs every day at midnight (00:00) UTC
// For Philippine time (UTC+8), this runs at 8:00 AM
// To run at midnight PHT, use: "0 16 * * *" (4:00 PM UTC = 12:00 AM PHT)
const handler = schedule("0 16 * * *", async () => {
  try {
    console.log("🔄 Starting daily credit reset job...");
    const startTime = Date.now();

    // Reset credits for all non-suspended students
    const result = await prisma.user.updateMany({
      where: {
        Role: "Student",
        OR: [
          { is_suspended: false },
          { 
            AND: [
              { is_suspended: true },
              { suspended_until: { lte: new Date() } }
            ]
          }
        ]
      },
      data: {
        queue_credits: 10,
        last_credit_reset: new Date()
      }
    });

    const duration = Date.now() - startTime;
    console.log(`✅ Successfully reset credits for ${result.count} users in ${duration}ms`);

    return {
      statusCode: 200,
      body: JSON.stringify({
        success: true,
        usersUpdated: result.count,
        timestamp: new Date().toISOString(),
        duration: `${duration}ms`
      })
    };
  } catch (error) {
    console.error("❌ Error resetting credits:", error);
    
    return {
      statusCode: 500,
      body: JSON.stringify({ 
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString()
      })
    };
  } finally {
    await prisma.$disconnect();
  }
});

export { handler };