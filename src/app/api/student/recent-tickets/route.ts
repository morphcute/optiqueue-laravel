import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await auth();

  if (!session?.user?.email) {
    return NextResponse.json([], { status: 200 });
  }

  const user = await prisma.user.findFirst({
    where: {
      Email: session.user.email,
      status: "Active",
    },
  });

  if (!user) {
    return NextResponse.json([], { status: 200 });
  }

  const tickets = await prisma.studentTicket.findMany({
    where: { userId: user.UserID },
    include: {
      queue: {
        select: {
          PreferredPrefix: true,
          TicketNumber: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  const mapped = tickets.map((t) => {
    const fullTicket = `${t.queue?.PreferredPrefix ?? ""}${
      t.queue?.TicketNumber ?? ""
    }`;

    return {
      id: t.id,
      ticketNumber: fullTicket || t.ticketNumber,
      serviceName: t.serviceName,
      departmentName: t.departmentName,
      createdAt: t.createdAt.toISOString(),
      status: t.status as
        | "waiting"
        | "called"
        | "serving"
        | "completed"
        | "no_show"
        | "canceled",
    };
  });

  return NextResponse.json(mapped);
}
