// ============================================
// 1. src/app/api/chat/start/route.ts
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

    if (user.Role.toUpperCase() !== "STUDENT") {
      return NextResponse.json(
        { error: "Only students can start conversations" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { serviceId, initialMessage, subject, message } = body;

    // Accept both 'message' and 'initialMessage' for compatibility
    const messageText = initialMessage || message;

    if (!serviceId || !messageText?.trim() || !subject?.trim()) {
      console.error("Missing required fields:", { serviceId, messageText, subject });
      return NextResponse.json(
        { error: "Service, subject, and message are required" },
        { status: 400 }
      );
    }

    // Check if there's already an open conversation
    const existing = await prisma.chatConversation.findFirst({
      where: {
        studentId: user.UserID,
        serviceId: Number(serviceId),
        status: { in: ["open", "pending"] },
      },
    });

    if (existing) {
      return NextResponse.json(
        {
          error: "You already have an open conversation for this service",
          conversationId: existing.id,
        },
        { status: 400 }
      );
    }

    // Create conversation and first message in a transaction
    const result = await prisma.$transaction(async (tx) => {
      const conversation = await tx.chatConversation.create({
        data: {
          studentId: user.UserID,
          serviceId: Number(serviceId),
          subject: subject?.trim() || null,
          status: "open",
          lastMessageAt: new Date(),
        },
        include: {
          service: { select: { Name: true, Prefix: true } },
          student: { select: { Name: true, Email: true } },
        },
      });

      const firstMessage = await tx.chatMessage.create({
        data: {
          conversationId: conversation.id,
          senderId: user.UserID,
          senderType: "student",
          message: messageText.trim(),
        },
      });

      return { conversation, firstMessage };
    });

    const { triggerConversationListChanged } = await import(
      "@/lib/chat-realtime"
    );
    triggerConversationListChanged(result.conversation.studentId);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("❌ Error starting conversation:", error);
    return NextResponse.json(
      { error: error.message || "Failed to start conversation" },
      { status: 500 }
    );
  }
}
