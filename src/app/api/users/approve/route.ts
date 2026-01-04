import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendRegistrationApprovedEmail } from "@/lib/email";

export async function POST(req: NextRequest) {
  try {
    const { userId } = await req.json();

    if (!userId) {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 }
      );
    }

    // Get pending user
    const pendingUser = await prisma.pendingUser.findUnique({
      where: { id: userId },
    });

    if (!pendingUser) {
      return NextResponse.json(
        { error: "Pending user not found" },
        { status: 404 }
      );
    }

    if (pendingUser.status !== "pending") {
      return NextResponse.json(
        { error: "User has already been reviewed" },
        { status: 400 }
      );
    }

    // Create approved user in main User table
    const newUser = await prisma.user.create({
      data: {
        Name: pendingUser.name,
        Username: pendingUser.username,
        Email: pendingUser.email,
        Password: pendingUser.password, // Already hashed
        Role: "Student",
        AssignedCounterID: 0,
        status: "Active",
        LoggedIn: "No", // Add this field
        total_queues_created: 0, // Add this field
        total_no_shows: 0, // Add this field
        total_canceled: 0, // Add this field
        is_suspended: false, // Add this field
        queue_credits: 10,
        last_credit_reset: new Date(),
      },
    });

    // Update pending user status
    await prisma.pendingUser.update({
      where: { id: userId },
      data: {
        status: "approved",
        reviewedAt: new Date(),
      },
    });

    // Send approval email
    await sendRegistrationApprovedEmail(pendingUser.email, pendingUser.name);

    return NextResponse.json({
      success: true,
      message: "User approved successfully",
      user: newUser,
    });
  } catch (error) {
    console.error("Error approving user:", error);
    return NextResponse.json(
      { error: "Failed to approve user" },
      { status: 500 }
    );
  }
}