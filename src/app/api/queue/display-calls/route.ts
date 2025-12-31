import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// Store the last fetch time globally
let lastDisplayPageLoadTime: Date = new Date();

export async function GET() {
  try {
    const now = new Date();
    const startTime = performance.now();

    // 🔥 OPTIMIZATION 1: Use Prisma relations instead of raw SQL with JOINs
    const calls = await prisma.call.findMany({
      where: {
        CalledDateTime: {
          gt: lastDisplayPageLoadTime,
        },
        queue: {
          Called: 1,
          Missed: 0,
        },
      },
      // 🔥 OPTIMIZATION 2: Only select needed fields
      select: {
        CallID: true,
        CalledDateTime: true,
        counter: {
          select: {
            Name: true,
          },
        },
        queue: {
          select: {
            PreferredPrefix: true,
            DefaultNumber: true,
            ServiceID: true,
          },
        },
      },
      orderBy: {
        CalledDateTime: "desc",
      },
      take: 200,
    });

    const endTime = performance.now();
    console.log(`Fetched calls in ${(endTime - startTime).toFixed(2)}ms`);

    // 🔥 OPTIMIZATION 3: Get service names in parallel batch query
    const serviceIds = [
      ...new Set(
        calls.map(
          (c: {
            queue: { ServiceID: number };
          }) => c.queue.ServiceID
        )
      ),
    ];

    let serviceMap: Record<number, string> = {};
    if (serviceIds.length > 0) {
      const services = await prisma.service.findMany({
        where: {
          ServiceID: {
            in: serviceIds,
          },
        },
        select: {
          ServiceID: true,
          Name: true,
        },
      });

      serviceMap = Object.fromEntries(
        services.map((s: { ServiceID: number; Name: string }) => [s.ServiceID, s.Name])
      );
    }

    // 🔥 OPTIMIZATION 4: Transform and group in memory (faster than DB grouping)
    const counterCallMap: Record<
      string,
      {
        CallID: number;
        CounterName: string;
        Prefix: string;
        TicketNumber: number;
        ServiceName: string;
        CalledDateTime: Date;
      }
    > = {};

    for (const call of calls) {
      const counterName = call.counter.Name;
      const existing = counterCallMap[counterName];

      if (
        !existing ||
        new Date(call.CalledDateTime) > new Date(existing.CalledDateTime)
      ) {
        counterCallMap[counterName] = {
          CallID: call.CallID,
          CounterName: counterName,
          Prefix: call.queue.PreferredPrefix,
          TicketNumber: call.queue.DefaultNumber,
          ServiceName: serviceMap[call.queue.ServiceID] || "Unknown",
          CalledDateTime: call.CalledDateTime,
        };
      }
    }

    const uniqueCalls = Object.values(counterCallMap);

    // Update the last load time for next request
    lastDisplayPageLoadTime = now;

    const res = NextResponse.json(
      { status: "success", calls: uniqueCalls },
      { status: 200 }
    );
    res.headers.set("Cache-Control", "no-store, max-age=0");
    return res;
  } catch (error) {
    console.error("Error fetching calls:", error);
    const res = NextResponse.json(
      { status: "error", message: "Failed to fetch calls" },
      { status: 500 }
    );
    res.headers.set("Cache-Control", "no-store, max-age=0");
    return res;
  }
}