// lib/reset-credits.ts
import { prisma } from "@/lib/prisma";
import { getPhilippineTime, isNewDay } from "@/lib/timezone";

/**
 * Checks if a user's credits need to be reset and resets them if necessary
 * Uses Asia/Manila timezone so "new day" is based on PH time, not UTC
 */
export async function checkAndResetCredits(userId: number) {
  try {
    const user = await prisma.user.findUnique({
      where: { UserID: userId },
      select: {
        last_credit_reset: true,
        queue_credits: true,
        is_suspended: true,
        suspended_until: true,
        Role: true,
      },
    });

    if (!user || user.Role !== "Student") return false;

    const now = getPhilippineTime();

    // Don't reset for currently suspended users
    const isSuspended =
      user.is_suspended &&
      user.suspended_until &&
      user.suspended_until > now;

    if (isSuspended) return false;

    // Check if it's a new day in PH time
    const shouldReset = isNewDay(user.last_credit_reset);

    if (shouldReset) {
      await prisma.user.update({
        where: { UserID: userId },
        data: {
          queue_credits: 10,
          last_credit_reset: now,
        },
      });

      console.log(
        `✅ Credits reset for user ${userId} at ${now.toLocaleString("en-PH", {
          timeZone: "Asia/Manila",
        })}`,
      );
      return true;
    }

    return false;
  } catch (error) {
    console.error("Error in checkAndResetCredits:", error);
    return false;
  }
}
