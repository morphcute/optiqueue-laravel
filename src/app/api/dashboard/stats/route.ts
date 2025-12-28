// src/app/api/dashboard/stats/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const serviceId = 1;

  try {
    const [queued] = await prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(*) as count 
      FROM queues 
      WHERE ServiceID = ${serviceId} 
        AND CreatedDateTime >= CURDATE()
    `;

    const [missed] = await prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(*) as count 
      FROM queues 
      WHERE ServiceID = ${serviceId} 
        AND Missed = 1 
        AND CreatedDateTime >= CURDATE()
    `;

    const [servedToday] = await prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(*) as count 
      FROM queues 
      WHERE ServiceID = ${serviceId} 
        AND Missed = 0 
        AND Called = 1 
        AND CreatedDateTime >= CURDATE()
    `;

    const [servedTotal] = await prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(*) as count 
      FROM queues 
      WHERE ServiceID = ${serviceId} 
        AND Missed = 0 
        AND Called = 1
    `;

    return NextResponse.json({
      todayQueued: Number(queued.count),
      todayMissed: Number(missed.count),
      todayServed: Number(servedToday.count),
      totalServed: Number(servedTotal.count),
      asOf: new Date().toISOString(),
    });
  } catch (err) {
    console.error("API error:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
