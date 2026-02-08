// ============================================
// FILE: src/app/api/chat/conversations/[id]/status/route.ts
// Update conversation status (staff only)
// ============================================
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentQueueUser } from "@/lib/auth";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentQueueUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const role = user.Role.toUpperCase();

    // Only staff and admins can update status
    if (role !== "STAFF" && role !== "ADMINISTRATOR") {
      return NextResponse.json(
        { error: "Only staff can update conversation status" },
        { status: 403 }
      );
    }

    const { status } = await request.json();

    const { id } = await params;
    const conversationId = parseInt(id);

    if (!["open", "resolved", "closed", "pending"].includes(status)) {
      return NextResponse.json(
        { error: "Invalid status. Use: open, resolved, closed, or pending" },
        { status: 400 }
      );
    }

    // Verify conversation exists
    const conversation = await prisma.chatConversation.findUnique({
      where: { id: conversationId },
    });

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      );
    }

    // Update the status
    const updated = await prisma.chatConversation.update({
      where: { id: conversationId },
      data: {
        status,
        updatedAt: new Date(),
      },
      include: {
        student: { select: { Name: true, Email: true } },
        service: { select: { Name: true, Prefix: true } },
      },
    });

    const { triggerConversationListChanged, triggerConversationUpdated } =
      await import("@/lib/chat-realtime");
    triggerConversationUpdated(conversationId, { status });
    triggerConversationListChanged(updated.studentId);

    return NextResponse.json({
      success: true,
      conversation: updated,
      message: `Conversation marked as ${status}`,
    });
  } catch (error: any) {
    console.error("❌ Error updating conversation status:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update status" },
      { status: 500 }
    );
  }
}
