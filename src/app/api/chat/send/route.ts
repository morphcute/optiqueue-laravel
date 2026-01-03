// ============================================
// FILE: src/app/api/chat/send/route.ts (UPDATED)
// Prevent messaging in closed/resolved conversations
// ============================================
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentQueueUser } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const user = await getCurrentQueueUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { conversationId, message } = body;

    if (!conversationId || !message?.trim()) {
      return NextResponse.json(
        { error: "Conversation ID and message are required" },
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

    // ✅ NEW: Prevent students from messaging resolved/closed conversations
    if (role === "STUDENT") {
      if (["closed", "resolved"].includes(conversation.status)) {
        return NextResponse.json(
          { 
            error: "This conversation has been closed. Please start a new conversation if you need further assistance.",
            code: "CONVERSATION_CLOSED"
          },
          { status: 403 }
        );
      }

      // Verify student owns this conversation
      if (conversation.studentId !== user.UserID) {
        return NextResponse.json(
          { error: "You can only send messages in your own conversations" },
          { status: 403 }
        );
      }
    }

    // Create the message
    const newMessage = await prisma.chatMessage.create({
      data: {
        conversationId: conversation.id,
        senderId: user.UserID,
        senderType: role === "STUDENT" ? "student" : "staff",
        message: message.trim(),
      },
      include: {
        sender: { select: { Name: true, Role: true } },
      },
    });

    // Update conversation
    const updateData: any = {
      lastMessageAt: new Date(),
    };

    // ✅ Staff can reopen closed conversations by replying
    if ((role === "STAFF" || role === "ADMINISTRATOR") && 
        ["closed", "resolved"].includes(conversation.status)) {
      updateData.status = "open";
    }

    await prisma.chatConversation.update({
      where: { id: conversation.id },
      data: updateData,
    });

    // If staff is sending, add them as participant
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