import { NextRequest, NextResponse } from "next/server";
import { getPusherServer } from "@/lib/pusher-server";
import { getCurrentQueueUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  CHAT_CHANNEL_CONVERSATION,
  CHAT_CHANNEL_USER,
  CHAT_CHANNEL_STAFF,
} from "@/lib/chat-realtime";

export const dynamic = "force-dynamic";

/**
 * Pusher private channel auth. Body: socket_id, channel_name (form or JSON).
 */
export async function POST(request: NextRequest) {
  const pusher = getPusherServer();
  if (!pusher) {
    return NextResponse.json(
      { error: "Realtime not configured" },
      { status: 503 }
    );
  }

  const user = await getCurrentQueueUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { socket_id?: string; channel_name?: string };
  const contentType = request.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    body = await request.json();
  } else {
    const formData = await request.formData();
    body = {
      socket_id: formData.get("socket_id") as string,
      channel_name: formData.get("channel_name") as string,
    };
  }

  const { socket_id, channel_name } = body;
  if (!socket_id || !channel_name) {
    return NextResponse.json(
      { error: "socket_id and channel_name required" },
      { status: 400 }
    );
  }

  const role = user.Role.toUpperCase();
  const userId = user.UserID;

  if (channel_name === CHAT_CHANNEL_STAFF) {
    if (role !== "STAFF" && role !== "ADMINISTRATOR") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const auth = pusher.authorizeChannel(socket_id, channel_name);
    return NextResponse.json(auth);
  }

  if (channel_name === CHAT_CHANNEL_USER(userId)) {
    const auth = pusher.authorizeChannel(socket_id, channel_name);
    return NextResponse.json(auth);
  }

  const convMatch = /^private-chat-c-(\d+)$/.exec(channel_name);
  if (convMatch) {
    const conversationId = parseInt(convMatch[1], 10);
    const conversation = await prisma.chatConversation.findUnique({
      where: { id: conversationId },
      select: { studentId: true, serviceId: true },
    });
    if (!conversation) {
      return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }
    if (role === "STUDENT") {
      if (conversation.studentId !== userId) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    } else if (role === "STAFF" || role === "ADMINISTRATOR") {
      const counters = await prisma.counter.findMany({
        where: { CountersID: user.AssignedCounterID },
        select: {
          AssignedService: true,
          AssignedService1: true,
          AssignedService2: true,
          AssignedService3: true,
          AssignedService4: true,
        },
      });
      const c = counters[0];
      if (!c) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      const serviceIds = new Set<number>([
        c.AssignedService,
        c.AssignedService1,
        c.AssignedService2,
        c.AssignedService3,
        c.AssignedService4,
      ].filter((id): id is number => id != null && id > 0));
      if (!serviceIds.has(conversation.serviceId)) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    } else {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const auth = pusher.authorizeChannel(socket_id, channel_name);
    return NextResponse.json(auth);
  }

  return NextResponse.json({ error: "Unknown channel" }, { status: 400 });
}
