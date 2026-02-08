// ============================================
// FILE: src/app/api/chat/send/route.ts
// Prevent messaging in closed/resolved conversations
// ============================================
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentQueueUser } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentQueueUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { conversationId, message, attachments } = body;

    if (!conversationId || (!message?.trim() && (!attachments || attachments.length === 0))) {
      return NextResponse.json(
        { error: "Conversation ID and message or attachment are required" },
        { status: 400 }
      );
    }

    const conversation = await prisma.chatConversation.findUnique({
      where: { id: Number(conversationId) },
    });

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      );
    }

    const role = user.Role.toUpperCase();

    // Prevent students from messaging resolved/closed conversations
    if (role === "STUDENT") {
      if (["closed", "resolved"].includes(conversation.status)) {
        return NextResponse.json(
          {
            error:
              "This conversation has been closed. Please start a new conversation if you need further assistance.",
            code: "CONVERSATION_CLOSED",
          },
          { status: 403 }
        );
      }

      if (conversation.studentId !== user.UserID) {
        return NextResponse.json(
          { error: "You can only send messages in your own conversations" },
          { status: 403 }
        );
      }
    }

    const newMessage = await prisma.chatMessage.create({
      data: {
        conversationId: conversation.id,
        senderId: user.UserID,
        senderType: role === "STUDENT" ? "student" : "staff",
        message: message?.trim() || "",
        attachments: attachments || [],
      },
      include: {
        sender: { select: { Name: true, Role: true } },
      },
    });

    const updateData: any = {
      lastMessageAt: new Date(),
    };

    // Staff can reopen closed conversations by replying
    if (
      (role === "STAFF" || role === "ADMINISTRATOR") &&
      ["closed", "resolved"].includes(conversation.status)
    ) {
      updateData.status = "open";
    }

    await prisma.chatConversation.update({
      where: { id: conversation.id },
      data: updateData,
    });

    const { triggerNewMessage } = await import("@/lib/chat-realtime");
    const messagePayload = {
      id: newMessage.id,
      message: newMessage.message,
      senderType: newMessage.senderType,
      createdAt: newMessage.createdAt.toISOString(),
      sender: newMessage.sender,
      isRead: newMessage.isRead,
      attachments: newMessage.attachments ?? undefined,
      conversationId: conversation.id,
    };
    triggerNewMessage(conversation.id, messagePayload, conversation.studentId);

    if (role === "STAFF" || role === "ADMINISTRATOR") {
      await prisma.chatParticipant.upsert({
        where: {
          conversationId_userId: {
            conversationId: conversation.id,
            userId: user.UserID,
          },
        },
        create: {
          conversationId: conversation.id,
          userId: user.UserID,
          counterId: user.AssignedCounterID,
          lastReadAt: new Date(),
        },
        update: {
          lastReadAt: new Date(),
        },
      });
    }

    return NextResponse.json(newMessage);
  } catch (error: any) {
    console.error("❌ Error sending message:", error);
    return NextResponse.json(
      { error: error.message || "Failed to send message" },
      { status: 500 }
    );
  }
}
