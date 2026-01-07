// src/app/api/users/approve/route.ts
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
        Password: pendingUser.password,
        Role: "Student",
        AssignedCounterID: 0,
        status: "Active",
        LoggedIn: "No",
        student_id: pendingUser.aid || null, // ✅ ADD THIS - Store AID as student_id
        total_queues_created: 0,
        total_no_shows: 0,
        total_canceled: 0,
        is_suspended: false,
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

    // Send approval email with detailed logging
    console.log("🔄 Sending approval email to:", pendingUser.email);
    const emailResult = await sendRegistrationApprovedEmail(
      pendingUser.email,
      pendingUser.name
    );

    if (!emailResult.success) {
      console.error("❌ Email sending failed:", emailResult.error);
      // Don't fail the whole operation, just log it
      console.warn("⚠️ User was approved but email failed to send");
    } else {
      console.log("✅ Approval email sent successfully!");
    }

    console.log("✅ User approved with student_id:", pendingUser.aid);

    return NextResponse.json({
      success: true,
      message: "User approved successfully",
      user: newUser,
      emailSent: emailResult.success,
    });
  } catch (error) {
    console.error("Error approving user:", error);
    return NextResponse.json(
      { error: "Failed to approve user" },
      { status: 500 }
    );
  }
}
