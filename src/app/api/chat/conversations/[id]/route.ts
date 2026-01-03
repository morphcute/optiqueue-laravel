// ============================================
// 4. src/app/api/chat/conversations/[id]/route.ts
// ============================================
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentQueueUser } from "@/lib/auth";

export async function GET(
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

    const conversation = await prisma.chatConversation.findUnique({
      where: { id: conversationId },
      include: {
        student: { select: { Name: true, Email: true, UserID: true } },
        service: { select: { Name: true, Prefix: true } },
        messages: {
          include: {
            sender: { select: { Name: true, Role: true } },
          },
          orderBy: { createdAt: "asc" },
        },
        participants: {
          include: {
            user: { select: { Name: true } },
            counter: { select: { Name: true } },
          },
        },
      },
    });

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      );
    }

    // Verify authorization
    const role = user.Role.toUpperCase();
    if (role === "STUDENT" && conversation.studentId !== user.UserID) {
      return NextResponse.json(
        { error: "You can only view your own conversations" },
        { status: 403 }
      );
    }

    // Mark messages as read
    if (role === "STUDENT" && conversation.studentId === user.UserID) {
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

    return NextResponse.json(conversation);
  } catch (error: any) {
    console.error("❌ Error fetching conversation:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch conversation" },
      { status: 500 }
    );
  }
}
