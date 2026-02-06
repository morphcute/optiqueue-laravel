import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json(
        { status: "error", message: "Unauthorized" },
        { status: 401 }
      );
    }

    const user = await prisma.user.findFirst({
      where: { Email: session.user.email },
      select: {
        UserID: true,
        queue_credits: true,
        is_suspended: true,
        suspended_until: true,
        total_no_shows: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { status: "error", message: "User not found" },
        { status: 404 }
      );
    }

    const isSuspended =
      user.is_suspended &&
      user.suspended_until &&
      new Date(user.suspended_until) > new Date();

    return NextResponse.json({
      status: "success",
      data: {
        userId: user.UserID,
        credits: user.queue_credits,
        isSuspended,
        suspendedUntil: user.suspended_until,
        totalNoShows: user.total_no_shows,
      },
    });
  } catch (error) {
    console.error("Error fetching student status:", error);
    return NextResponse.json(
      { status: "error", message: "Internal server error" },
      { status: 500 }
    );
  }
}
