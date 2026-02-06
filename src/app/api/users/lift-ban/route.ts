// src/app/api/users/lift-ban/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const { userId } = await req.json();

    if (!userId) {
      return NextResponse.json(
        { status: "error", message: "User ID is required" },
        { status: 400 }
      );
    }

    // Lift the ban by resetting suspended_until to null
    // Also reset no-show count to give them a fresh start
    const updatedUser = await prisma.user.update({
      where: { UserID: parseInt(userId) },
      data: {
        suspended_until: null,
        total_no_shows: 0, // Optional: Reset their strike count
      },
    });

    return NextResponse.json({
      status: "success",
      message: "User suspension lifted successfully",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Failed to lift ban:", error);
    return NextResponse.json(
      { status: "error", message: "Internal server error" },
      { status: 500 }
    );
  }
}
