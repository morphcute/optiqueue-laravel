import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const year = Number(searchParams.get("year")) || new Date().getFullYear();
    const week = Number(searchParams.get("week")) || getCurrentWeekManila();

    // Year bounds (UTC)
    const yearStartUtc = new Date(Date.UTC(year, 0, 1, 0, 0, 0));
    const nextYearStartUtc = new Date(Date.UTC(year + 1, 0, 1, 0, 0, 0));

    // Queues for the year
    const queues = await prisma.queue.findMany({
      where: {
        CreatedDateTime: {
          gte: yearStartUtc,
          lt: nextYearStartUtc,
        },
      },
      select: {
        QueueID: true,
        CreatedDateTime: true,
        Called: true,
        Missed: true,
      },
    });

    // First call per queue (for wait computation)
    const calls = await prisma.call.groupBy({
      by: ["QueueID"],
      _min: { CalledDateTime: true },
      where: {
        CalledDateTime: {
          gte: yearStartUtc,
          lt: nextYearStartUtc,
        },
      },
    });

    const firstCallMap = new Map<number, Date>();
    calls.forEach((c) => {
      if (c._min.CalledDateTime) {
        firstCallMap.set(c.QueueID, c._min.CalledDateTime);
      }
    });

    // Week bounds in Manila
    const weekStart = getDateOfWeek(year, week);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);

    const toManila = (d: Date) =>
      new Date(
        d.toLocaleString("en-US", {
          timeZone: "Asia/Manila",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        }),
      );

    const keyForDate = (d: Date) => {
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      return `${yyyy}-${mm}-${dd}`;
    };

    type DayAgg = {
      count: number;
      served: number;
      missed: number;
      waits: number[]; // ms
      calls: Date[];   // for peak hour
    };

    const perDay = new Map<string, DayAgg>();

    // Aggregate queues per Manila day
    for (const q of queues) {
      const manilaCreated = toManila(q.CreatedDateTime);
      if (manilaCreated < weekStart || manilaCreated > weekEnd) continue;

      const key = keyForDate(manilaCreated);
      const agg = perDay.get(key) ?? {
        count: 0,
        served: 0,
        missed: 0,
        waits: [],
        calls: [],
      };

      agg.count += 1;
      if (q.Called === 1 && q.Missed === 0) agg.served += 1;
      if (q.Missed === 1) agg.missed += 1;

      const firstCall = firstCallMap.get(q.QueueID);
      if (firstCall) {
        const waitMs =
          new Date(firstCall).getTime() -
          new Date(q.CreatedDateTime).getTime();
        if (waitMs > 0) agg.waits.push(waitMs);
        agg.calls.push(firstCall);
      }

      perDay.set(key, agg);
    }

    const days = [
      "Sunday",
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
    ];
    const completeData: any[] = [];

    for (let i = 0; i < 7; i++) {
      const current = new Date(weekStart);
      current.setDate(current.getDate() + i);
      const key = keyForDate(current);
      const agg = perDay.get(key);

      const count = agg?.count ?? 0;
      const served = agg?.served ?? 0;
      const missed = agg?.missed ?? 0;

      const totalForRate = served + missed;
      const successRate =
        totalForRate > 0 ? Math.round((served / totalForRate) * 100) : 0;

      let avgWaitMinutes = 0;
      if (agg && agg.waits.length > 0) {
        const totalMs = agg.waits.reduce((s, w) => s + w, 0);
        avgWaitMinutes = Math.round(totalMs / agg.waits.length / 60000);
      }

      const peakHour =
        agg && agg.calls.length > 0 ? calculatePeakHour(agg.calls) : "N/A";

      completeData.push({
        day: days[current.getDay()],
        date: key,
        count,
        served,
        missed,
        successRate,
        avgWaitMinutes,
        peakHour,
      });
    }

    return NextResponse.json({ year, week, data: completeData });
  } catch (error) {
    console.error("Daily analytics error:", error);
    return NextResponse.json(
      { error: "Failed to fetch analytics" },
      { status: 500 },
    );
  }
}

/* Helpers – same signatures as your original file */

function getCurrentWeekManila(): number {
  const now = new Date();
  const manilaDate = new Date(
    now.toLocaleString("en-US", { timeZone: "Asia/Manila" }),
  );
  return getWeekNumber(manilaDate);
}

function getWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

function getDateOfWeek(year: number, week: number): Date {
  const simple = new Date(year, 0, 1 + (week - 1) * 7);
  const dow = simple.getDay();
  const ISOweekStart = simple;
  if (dow <= 4) ISOweekStart.setDate(simple.getDate() - simple.getDay() + 1);
  else ISOweekStart.setDate(simple.getDate() + 8 - simple.getDay());
  return ISOweekStart;
}

function calculatePeakHour(calls: Date[]): string {
  if (calls.length === 0) return "N/A";
  const counts: Record<number, number> = {};
  for (const c of calls) {
    const h = new Date(c).getHours();
    counts[h] = (counts[h] || 0) + 1;
  }
  let peak = 0;
  let max = 0;
  for (const [hStr, c] of Object.entries(counts)) {
    const h = Number(hStr);
    if (c > max) {
      max = c;
      peak = h;
    }
  }
  const end = Math.min(peak + 2, 23);
  const fmt = (h: number) => {
    if (h === 0) return "12 AM";
    if (h === 12) return "12 PM";
    if (h < 12) return `${h} AM`;
    return `${h - 12} PM`;
  };
  return `${fmt(peak)}-${fmt(end)}`;
}
