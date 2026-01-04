// src/app/api/users/pending/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentQueueUser } from "@/lib/auth";
import { sendRegistrationApprovedEmail, sendRegistrationRejectedEmail } from "@/lib/email";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentQueueUser();

    if (!user || (user.Role !== "Administrator" && user.Role !== "ADMINISTRATOR")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { action, rejectionReason } = await request.json();
    
    // Await params since it's now a Promise in Next.js 15
    const { id } = await params;
    const pendingUserId = parseInt(id);

    const pendingUser = await prisma.pendingUser.findUnique({
      where: { id: pendingUserId },
    });

    if (!pendingUser) {
      return NextResponse.json({ error: "Pending user not found" }, { status: 404 });
    }

    if (action === "approve") {
      // Create actual user
      await prisma.user.create({
        data: {
          Name: pendingUser.name,
          Email: pendingUser.email,
          Username: pendingUser.username,
          Password: pendingUser.password,
          Role: "Student",
          AssignedCounterID: 0,
          status: "Active",
          LoggedIn: "No",
          total_queues_created: 0,
          total_no_shows: 0,
          total_canceled: 0,
          is_suspended: false,
          queue_credits: 10,
        },
      });

      // Update pending user status
      await prisma.pendingUser.update({
        where: { id: pendingUserId },
        data: {
          status: "approved",
          reviewedAt: new Date(),
          reviewedBy: user.UserID,
        },
      });

      // Send approval email
      await sendRegistrationApprovedEmail(pendingUser.email, pendingUser.name);

      return NextResponse.json({ success: true, message: "User approved" });
    } else if (action === "reject") {
      // Update pending user status
      await prisma.pendingUser.update({
        where: { id: pendingUserId },
        data: {
          status: "rejected",
          rejectionReason,
          reviewedAt: new Date(),
          reviewedBy: user.UserID,
        },
      });

      // Send rejection email
      await sendRegistrationRejectedEmail(pendingUser.email, pendingUser.name, rejectionReason);

      return NextResponse.json({ success: true, message: "User rejected" });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Error processing pending user:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}