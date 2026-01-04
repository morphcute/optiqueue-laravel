import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendRegistrationRejectedEmail } from "@/lib/email";

export async function POST(req: NextRequest) {
  try {
    const { userId, reason } = await req.json();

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

    // Update pending user status to rejected
    await prisma.pendingUser.update({
      where: { id: userId },
      data: {
        status: "rejected",
        rejectionReason: reason || "Your registration did not meet our requirements",
        reviewedAt: new Date(),
      },
    });

    // Send rejection email with detailed logging
    console.log("🔄 Sending rejection email to:", pendingUser.email);
    const emailResult = await sendRegistrationRejectedEmail(
      pendingUser.email,
      pendingUser.name,
      reason
    );

    if (!emailResult.success) {
      console.error("❌ Email sending failed:", emailResult.error);
      console.warn("⚠️ User was rejected but email failed to send");
    } else {
      console.log("✅ Rejection email sent successfully!");
    }

    return NextResponse.json({
      success: true,
      message: "User rejected successfully",
      emailSent: emailResult.success,
    });
  } catch (error) {
    console.error("Error rejecting user:", error);
    return NextResponse.json(
      { error: "Failed to reject user" },
      { status: 500 }
    );
  }
}