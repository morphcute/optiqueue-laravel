import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const year = Number(searchParams.get("year")) || new Date().getFullYear();
    const week = Number(searchParams.get("week")) || getCurrentWeekManila();

    // Fetch all queue records for the year (UTC)
    const allRows = await prisma.queue.findMany({
      where: {
        CreatedDateTime: {
          gte: new Date(Date.UTC(year, 0, 1, 0, 0, 0)),
          lt: new Date(Date.UTC(year + 1, 0, 1, 0, 0, 0)),
        },
      },
      select: {
        CreatedDateTime: true,
      },
    });

    // Get week start and end dates
    const weekStart = getDateOfWeek(year, week);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);

    // Convert UTC to Asia/Manila and group by day
    const dailyCounts = new Map<string, number>();

    allRows.forEach((row: { CreatedDateTime: Date }) => {
      // Convert UTC to Asia/Manila (+08:00)
      const utcDate = new Date(row.CreatedDateTime);
      const manilaDate = new Date(
        utcDate.toLocaleString("en-US", {
          timeZone: "Asia/Manila",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        })
      );

      // Check if date is within the week
      if (manilaDate >= weekStart && manilaDate <= weekEnd) {
        const yyyy = manilaDate.getFullYear();
        const mm = String(manilaDate.getMonth() + 1).padStart(2, "0");
        const dd = String(manilaDate.getDate()).padStart(2, "0");
        const dateStr = `${yyyy}-${mm}-${dd}`;

        dailyCounts.set(dateStr, (dailyCounts.get(dateStr) ?? 0) + 1);
      }
    });

    // Generate all 7 days of the week with day names
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const completeData = [];

    for (let i = 0; i < 7; i++) {
      const currentDate = new Date(weekStart);
      currentDate.setDate(currentDate.getDate() + i);

      const yyyy = currentDate.getFullYear();
      const mm = String(currentDate.getMonth() + 1).padStart(2, "0");
      const dd = String(currentDate.getDate()).padStart(2, "0");
      const dateStr = `${yyyy}-${mm}-${dd}`;

      const dayIndex = currentDate.getDay();
      const dayName = days[dayIndex];

      completeData.push({
        day: dayName,
        date: dateStr,
        count: dailyCounts.get(dateStr) ?? 0,
      });
    }

    return NextResponse.json({
      year,
      week,
      data: completeData,
    });

  } catch (error) {
    console.error("Daily analytics error:", error);
    return NextResponse.json(
      { error: "Failed to fetch analytics" },
      { status: 500 }
    );
  }
}

/**
 * Get current week number in Asia/Manila timezone
 */
function getCurrentWeekManila(): number {
  const now = new Date();
  const manilaDate = new Date(
    now.toLocaleString("en-US", {
      timeZone: "Asia/Manila",
    })
  );
  return getWeekNumber(manilaDate);
}

/**
 * Get ISO week number (1-53) for a given date
 */
function getWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
}

/**
 * Get the Monday (start of week) for a given year and week number
 */
function getDateOfWeek(year: number, week: number): Date {
  const simple = new Date(year, 0, 1 + (week - 1) * 7);
  const dow = simple.getDay();
  const ISOweekStart = simple;
  if (dow <= 4)
    ISOweekStart.setDate(simple.getDate() - simple.getDay() + 1);
  else
    ISOweekStart.setDate(simple.getDate() + 8 - simple.getDay());
  return ISOweekStart;
}