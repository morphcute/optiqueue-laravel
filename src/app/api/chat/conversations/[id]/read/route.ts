// ============================================
// src/app/api/chat/conversations/[id]/read/route.ts
// ============================================
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentQueueUser } from "@/lib/auth";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentQueueUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const conversationId = parseInt(id);

    if (isNaN(conversationId)) {
      return NextResponse.json(
        { error: "Invalid conversation ID" },
        { status: 400 }
      );
    }

    const role = user.Role.toUpperCase();

    // Mark messages as read based on role
    if (role === "STUDENT") {
      await prisma.chatMessage.updateMany({
        where: {
          conversationId,
          senderType: "staff",
          isRead: false,
        },
        data: { isRead: true, readAt: new Date() },
      });
    } else if (role === "STAFF" || role === "ADMINISTRATOR") {
      await prisma.chatMessage.updateMany({
        where: {
          conversationId,
          senderType: "student",
          isRead: false,
        },
        data: { isRead: true, readAt: new Date() },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("❌ Error marking as read:", error);
    return NextResponse.json(
      { error: error.message || "Failed to mark as read" },
      { status: 500 }
    );
  }
}
