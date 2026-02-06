// ============================================
// FILE: src/app/api/chat/conversations/route.ts
// Get conversations with better filtering
// ============================================
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentQueueUser } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentQueueUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const role = user.Role.toUpperCase();

    if (role === "STUDENT") {
      const conversations = await prisma.chatConversation.findMany({
        where: { studentId: user.UserID },
        include: {
          service: { select: { Name: true, Prefix: true } },
          messages: {
            orderBy: { createdAt: "desc" },
            take: 1,
          },
          _count: {
            select: {
              messages: { where: { isRead: false, senderType: "staff" } },
            },
          },
        },
        orderBy: { lastMessageAt: "desc" },
      });

      return NextResponse.json(conversations);
    } else if (role === "STAFF" || role === "ADMINISTRATOR") {
      const allCounters = await prisma.counter.findMany({
        select: {
          CountersID: true,
          AssignedService: true,
          AssignedService1: true,
          AssignedService2: true,
          AssignedService3: true,
          AssignedService4: true,
        },
      });

      const userCounter = allCounters.find(
        (c) => c.CountersID === user.AssignedCounterID
      );

      if (!userCounter) {
        return NextResponse.json([]);
      }

      const serviceIds = new Set<number>();
      [
        userCounter.AssignedService,
        userCounter.AssignedService1,
        userCounter.AssignedService2,
        userCounter.AssignedService3,
        userCounter.AssignedService4,
      ].forEach((id) => {
        if (id && id > 0) serviceIds.add(id);
      });

      const conversations = await prisma.chatConversation.findMany({
        where: {
          serviceId: { in: Array.from(serviceIds) },
        },
        include: {
          student: { select: { Name: true, Email: true } },
          service: { select: { Name: true, Prefix: true } },
          messages: {
            orderBy: { createdAt: "desc" },
            take: 1,
          },
          participants: {
            include: {
              user: { select: { Name: true } },
              counter: { select: { Name: true } },
            },
          },
          _count: {
            select: {
              messages: { where: { isRead: false, senderType: "student" } },
            },
          },
          callLogs: {
            where: { status: { in: ["calling", "active"] } },
            select: { 
              status: true, 
              startedAt: true, 
              id: true,
              answeredBy: true,
              answerer: {
                select: { Name: true }
              }
            },
            orderBy: { startedAt: "desc" },
            take: 1
          }
        },
        orderBy: { lastMessageAt: "desc" },
      });

      return NextResponse.json(conversations);
    }

    return NextResponse.json([]);
  } catch (error: any) {
    console.error("❌ Error fetching conversations:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch conversations" },
      { status: 500 }
    );
  }
}
