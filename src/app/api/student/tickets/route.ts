// src/app/api/student/tickets/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get("session_token");

    if (!sessionCookie) {
      return NextResponse.json(
        { status: "error", message: "Unauthorized" },
        { status: 401 }
      );
    }

    const session = await prisma.session.findUnique({
      where: { session_token: sessionCookie.value },
      include: { user: true },
    });

    if (!session || session.expires_at < new Date()) {
      return NextResponse.json(
        { status: "error", message: "Session expired" },
        { status: 401 }
      );
    }

    const tickets = await prisma.studentTicket.findMany({
      where: { userId: session.user.UserID },
      include: {
        queue: {
          select: {
            Called: true,
            Missed: true,
            CreatedDateTime: true,
            canceled_by_user: true,
            was_no_show: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 10,
    });

    return NextResponse.json({ status: "success", tickets });
  } catch (error) {
    console.error("Error fetching tickets:", error);
    return NextResponse.json(
      { status: "error", message: "Failed to fetch tickets" },
      { status: 500 }
    );
  }
}
