import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentQueueUser } from "@/lib/auth";

export async function POST(
  request: NextRequest,
  props: { params: Promise<{ id: string }> }
) {
  const params = await props.params;
  try {
    const user = await getCurrentQueueUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const messageId = parseInt(params.id);
    if (isNaN(messageId)) {
      return NextResponse.json({ error: "Invalid message ID" }, { status: 400 });
    }

    const { emoji } = await request.json();
    if (!emoji) {
      return NextResponse.json({ error: "Emoji is required" }, { status: 400 });
    }

    const message = await prisma.chatMessage.findUnique({
      where: { id: messageId },
    });

    if (!message) {
      return NextResponse.json({ error: "Message not found" }, { status: 404 });
    }

    // Parse existing reactions
    let reactions: any[] = [];
    if (message.reactions && Array.isArray(message.reactions)) {
      reactions = message.reactions;
    }

    const existingReactionIndex = reactions.findIndex((r: any) => r.emoji === emoji);
    const userName = user.Name;

    if (existingReactionIndex >= 0) {
      const reaction = reactions[existingReactionIndex];
      const userIndex = reaction.users.indexOf(userName);

      if (userIndex >= 0) {
        // Remove user from reaction
        reaction.users.splice(userIndex, 1);
        reaction.count--;
        if (reaction.count === 0) {
          reactions.splice(existingReactionIndex, 1);
        }
      } else {
        // Add user to reaction
        reaction.users.push(userName);
        reaction.count++;
      }
    } else {
      // Create new reaction
      reactions.push({
        emoji,
        count: 1,
        users: [userName],
      });
    }

    const updatedMessage = await prisma.chatMessage.update({
      where: { id: messageId },
      data: { reactions },
    });

    return NextResponse.json(updatedMessage);
  } catch (error: any) {
    console.error("Error toggling reaction:", error);
    return NextResponse.json(
      { error: "Failed to toggle reaction" },
      { status: 500 }
    );
  }
}
