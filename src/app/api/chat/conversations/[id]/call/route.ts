// src/app/api/chat/conversations/[id]/call/route.ts
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Parse user ID - session.user.id is String(User.UserID)
    const userId = parseInt(session.user.id);
    
    const params = await context.params;
    const conversationId = parseInt(params.id);
    const { action, callerName } = await req.json();

    // Determine user role
    const userRole = session.user.role?.toUpperCase();
    const isStaffOrAdmin = userRole === "STAFF" || userRole === "ADMINISTRATOR" || userRole === "ADMIN";

    // Build where clause based on role
    const whereClause = isStaffOrAdmin
      ? { id: conversationId }
      : {
          id: conversationId,
          OR: [
            { studentId: userId },
            {
              participants: {
                some: { userId: userId },
              },
            },
          ],
        };

    // Verify conversation exists and user has access
    const conversation = await prisma.chatConversation.findFirst({
      where: whereClause,
      include: {
        student: true,
        service: true,
        participants: {
          include: {
            user: true,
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

    // Determine caller type
    const callerType = isStaffOrAdmin ? "staff" : "student";

    switch (action) {
      case "start": {
        console.log(`User ${userId} starting call for conversation ${conversationId}`);
        
        // Create call log
        const roomName = `support-conv-${conversationId}-${Date.now()}`;
        
        const callLog = await prisma.callLog.create({
          data: {
            conversationId,
            callerId: userId,
            callerType,
            roomName,
            status: "calling",
          },
        });

        console.log(`Call log created: ${callLog.id}, status: ${callLog.status}`);

        return NextResponse.json({
          success: true,
          roomName: callLog.roomName,
          callLogId: callLog.id,
        });
      }

      case "answer": {
        console.log(`User ${userId} answering call for conversation ${conversationId}`);
        
        // Update call log to active
        const activeCall = await prisma.callLog.findFirst({
          where: {
            conversationId,
            status: "calling",
          },
          orderBy: {
            startedAt: "desc",
          },
        });

        if (activeCall) {
          const updated = await prisma.callLog.update({
            where: { id: activeCall.id },
            data: {
              status: "active",
              answeredAt: new Date(),
            },
          });
          
          console.log(`Call ${updated.id} status updated to: ${updated.status}`);
        } else {
          console.error("No calling call found to answer");
        }

        return NextResponse.json({ success: true });
      }

      case "decline": {
        console.log(`User ${userId} declining call for conversation ${conversationId}`);
        
        // Mark call as declined
        const callingCall = await prisma.callLog.findFirst({
          where: {
            conversationId,
            status: "calling",
          },
          orderBy: {
            startedAt: "desc",
          },
        });

        if (callingCall) {
          await prisma.callLog.update({
            where: { id: callingCall.id },
            data: {
              status: "declined",
              endedAt: new Date(),
            },
          });
          
          console.log(`Call ${callingCall.id} declined`);
        }

        return NextResponse.json({ success: true });
      }

      case "end": {
        console.log(`User ${userId} ending call for conversation ${conversationId}`);
        
        // End active call
        const activeCall = await prisma.callLog.findFirst({
          where: {
            conversationId,
            status: { in: ["calling", "active"] },
          },
          orderBy: {
            startedAt: "desc",
          },
        });

        if (activeCall) {
          const endedAt = new Date();
          const duration = activeCall.answeredAt
            ? Math.floor(
                (endedAt.getTime() - activeCall.answeredAt.getTime()) / 1000
              )
            : 0;

          await prisma.callLog.update({
            where: { id: activeCall.id },
            data: {
              status: "ended",
              endedAt,
              duration,
            },
          });
          
          console.log(`Call ${activeCall.id} ended, duration: ${duration}s`);
        }

        return NextResponse.json({ success: true });
      }

      default:
        return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }
  } catch (error) {
    console.error("Error handling call:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params;
    const conversationId = parseInt(params.id);

    // Get active call for this conversation
    const activeCall = await prisma.callLog.findFirst({
      where: {
        conversationId,
        status: { in: ["calling", "active"] },
      },
      include: {
        caller: {
          select: {
            UserID: true,
            Name: true,
            Role: true,
          },
        },
      },
      orderBy: {
        startedAt: "desc",
      },
    });

    return NextResponse.json({
      active: !!activeCall,
      callInfo: activeCall || null,
    });
  } catch (error) {
    console.error("Error getting call info:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}