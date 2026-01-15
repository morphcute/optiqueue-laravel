// ============================================
// FILE 3: src/app/api/cron/reset-credits/route.ts
// ============================================
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getManilaTimeString, getManilaDayBounds } from "@/utils/time";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  try {
    // Security: Verify this is a Vercel Cron request
    const authHeader = request.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET;

    if (authHeader !== `Bearer ${cronSecret}`) {
      console.log("❌ Unauthorized cron request attempt");
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    console.log("🔄 Starting daily credit reset job...");
    console.log("🕐 Manila Time:", getManilaTimeString());
    const startTime = Date.now();

    const { manilaDateString } = getManilaDayBounds();
    console.log("📅 Resetting credits for Manila date:", manilaDateString);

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
    console.log("🕐 Completed at Manila Time:", getManilaTimeString());

    return NextResponse.json({
      success: true,
      usersUpdated: result.count,
      manilaTime: getManilaTimeString(),
      manilaDate: manilaDateString,
      timestamp: new Date().toISOString(),
      duration: `${duration}ms`
    });

  } catch (error) {
    console.error("❌ Error resetting credits:", error);
    
    return NextResponse.json(
      { 
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
        manilaTime: getManilaTimeString(),
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    );
  }
}