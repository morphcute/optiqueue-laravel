import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// Store the last fetch time globally
let lastDisplayPageLoadTime: Date = new Date();

export async function GET() {
  try {
    const now = new Date();
    const startTime = performance.now();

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
      select: {
        CallID: true,
        CalledDateTime: true,
        counter: {
          select: { Name: true },
        },
        queue: {
          select: {
            PreferredPrefix: true,
            TicketNumber: true,         // numeric part
            ServiceID: true,
            TransferredTicket: true,
            TransferredServiceID: true,
          },
        },
      },
      orderBy: { CalledDateTime: "desc" },
      take: 200,
    });

    const endTime = performance.now();
    console.log(`Fetched calls in ${(endTime - startTime).toFixed(2)}ms`);

    // Collect effective service IDs (original vs transferred)
    const serviceIds = [
      ...new Set(
        calls.map((c) => {
          const q = c.queue;
          return q.TransferredTicket === 1 && q.TransferredServiceID !== null
            ? q.TransferredServiceID
            : q.ServiceID;
        }),
      ),
    ];

    let serviceMap: Record<number, string> = {};
    if (serviceIds.length > 0) {
      const services = await prisma.service.findMany({
        where: { ServiceID: { in: serviceIds } },
        select: { ServiceID: true, Name: true },
      });

      serviceMap = Object.fromEntries(
        services.map((s) => [s.ServiceID, s.Name]),
      );
    }

    // For each counter, keep only the latest call
    const counterCallMap: Record<
      string,
      {
        CallID: number;
        CounterName: string;
        Prefix: string;
        TicketNumber: string;
        ServiceName: string;
        CalledDateTime: Date;
      }
    > = {};

    for (const call of calls) {
      const counterName = call.counter.Name;
      const q = call.queue;

      const effectiveServiceId =
        q.TransferredTicket === 1 && q.TransferredServiceID !== null
          ? q.TransferredServiceID
          : q.ServiceID;

      const fullTicket =
        (q.PreferredPrefix ?? "") + String(q.TicketNumber ?? "");

      const existing = counterCallMap[counterName];

      if (
        !existing ||
        new Date(call.CalledDateTime) > new Date(existing.CalledDateTime)
      ) {
        counterCallMap[counterName] = {
          CallID: call.CallID,
          CounterName: counterName,
          Prefix: q.PreferredPrefix ?? "",
          TicketNumber: fullTicket, // prefixed ticket for display
          ServiceName: serviceMap[effectiveServiceId] || "Unknown",
          CalledDateTime: call.CalledDateTime,
        };
      }
    }

    const uniqueCalls = Object.values(counterCallMap);

    // Update the last load time for next request
    lastDisplayPageLoadTime = now;

    const res = NextResponse.json(
      { status: "success", calls: uniqueCalls },
      { status: 200 },
    );
    res.headers.set("Cache-Control", "no-store, max-age=0");
    return res;
  } catch (error) {
    console.error("Error fetching calls:", error);
    const res = NextResponse.json(
      { status: "error", message: "Failed to fetch calls" },
      { status: 500 },
    );
    res.headers.set("Cache-Control", "no-store, max-age=0");
    return res;
  }
}
