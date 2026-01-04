import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const year = Number(searchParams.get("year")) || new Date().getFullYear();

    const yearStartUtc = new Date(Date.UTC(year, 0, 1, 0, 0, 0));
    const nextYearStartUtc = new Date(Date.UTC(year + 1, 0, 1, 0, 0, 0));

    // Queues + first call per queue in the year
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

    const toManila = (d: Date) =>
      new Date(
        d.toLocaleString("en-US", {
          timeZone: "Asia/Manila",
        }),
      );

    type MonthAgg = {
      count: number;
      served: number;
      missed: number;
      waits: number[]; // ms
      calls: Date[];   // for peak hour
    };

    const byMonth = new Map<number, MonthAgg>(); // 1-12

    for (const q of queues) {
      const mdate = toManila(q.CreatedDateTime);
      const m = mdate.getMonth() + 1;

      const agg = byMonth.get(m) ?? {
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

      byMonth.set(m, agg);
    }

    const monthNames = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];

    const data = monthNames.map((name, idx) => {
      const monthNum = idx + 1;
      const agg = byMonth.get(monthNum);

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

      return {
        month: name,
        month_num: monthNum,
        count,
        served,
        missed,
        successRate,
        avgWaitMinutes,
        peakHour,
      };
    });

    return NextResponse.json({ year, data });
  } catch (error) {
    console.error("Monthly analytics error:", error);
    return NextResponse.json(
      { error: "Failed to fetch analytics" },
      { status: 500 },
    );
  }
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
