// ============================================
// FILE 4: Add Close/Resolve Conversation API (Staff Only)
// src/app/api/chat/close/route.ts
// ============================================
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const role = user.role.toUpperCase();
    if (role !== "STAFF" && role !== "ADMINISTRATOR") {
      return NextResponse.json(
        { error: "Only staff can close conversations" },
        { status: 403 }
      );
    }

    const { conversationId, status } = await request.json();

    if (!["closed", "resolved"].includes(status)) {
      return NextResponse.json(
        { error: "Invalid status. Use 'closed' or 'resolved'" },
        { status: 400 }
      );
    }

    const conversation = await prisma.chatConversation.update({
      where: { id: conversationId },
      data: {
        status,
        updatedAt: new Date(),
      },
    });

    const { triggerConversationListChanged, triggerConversationUpdated } =
      await import("@/lib/chat-realtime");
    triggerConversationUpdated(conversationId, { status });
    triggerConversationListChanged(conversation.studentId);

    return NextResponse.json(conversation);
  } catch (error) {
    console.error("Error closing conversation:", error);
    return NextResponse.json(
      { error: "Failed to close conversation" },
      { status: 500 }
    );
  }
}
