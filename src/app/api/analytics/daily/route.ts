import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const year = searchParams.get("year") || new Date().getFullYear().toString();
    const week = searchParams.get("week") || getCurrentWeek().toString();

    // Get data for specific week using Prisma raw query
    const rows = await prisma.$queryRaw<
      Array<{ day: string; date: Date; count: bigint }>
    >`
      SELECT 
        DAYNAME(CreatedDateTime) as day,
        DATE(CreatedDateTime) as date,
        COUNT(*) as count
      FROM queues
      WHERE YEAR(CreatedDateTime) = ${parseInt(year)}
        AND WEEK(CreatedDateTime, 1) = ${parseInt(week)}
      GROUP BY DATE(CreatedDateTime), DAYNAME(CreatedDateTime)
      ORDER BY DATE(CreatedDateTime) ASC
    `;

    // Convert BigInt to Number for JSON serialization
    const data = rows.map(row => ({
      day: row.day,
      date: row.date,
      count: Number(row.count)
    }));

    return NextResponse.json({ data, year, week });
  } catch (error) {
    console.error("Error fetching daily analytics:", error);
    return NextResponse.json(
      { error: "Failed to fetch analytics" },
      { status: 500 }
    );
  }
}

function getCurrentWeek() {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  const diff = now.getTime() - start.getTime();
  const oneWeek = 1000 * 60 * 60 * 24 * 7;
  return Math.floor(diff / oneWeek);
}
