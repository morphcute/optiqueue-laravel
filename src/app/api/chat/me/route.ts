import { NextResponse } from "next/server";
import { getCurrentQueueUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * Returns current user's queue UserID and role for chat (realtime channel subscription).
 */
export async function GET() {
  const user = await getCurrentQueueUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const role = user.Role.toUpperCase();
  return NextResponse.json({
    userId: user.UserID,
    role,
    isStaff: role === "STAFF" || role === "ADMINISTRATOR",
  });
}
