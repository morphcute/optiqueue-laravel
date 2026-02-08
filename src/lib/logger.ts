import { prisma } from "@/lib/prisma";

export async function logAction(
  userId: number,
  action: string,
  details?: any,
  ipAddress?: string
) {
  try {
    await prisma.userLog.create({
      data: {
        userId,
        action,
        details: details ? JSON.stringify(details) : null,
        ipAddress: ipAddress || null,
      },
    });
  } catch (error) {
    console.error("Failed to create user log:", error);
    // Don't throw error to avoid blocking the main action
  }
}
