// src/app/api/dashboard/route.ts (example path)
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function getManilaDayBounds() {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  const [{ value: year }, , { value: month }, , { value: day }] =
    formatter.formatToParts(now);

  const startManila = new Date(`${year}-${month}-${day}T00:00:00+08:00`);
  const endManila = new Date(`${year}-${month}-${day}T23:59:59.999+08:00`);

  return { startManila, endManila };
}

function safeZeroResponse() {
  return NextResponse.json({
    todayQueued: 0,
    todayMissed: 0,
    todayServed: 0,
    totalServed: 0,
    activeQueue: 0,
    asOf: new Date().toISOString(),
  });
}

export async function GET() {
  try {
    const { startManila, endManila } = getManilaDayBounds();

    // ✅ Check queues table exists (your schema uses @@map("queues"))
    const tableCheck = await prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(*)::bigint AS count
      FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = 'queues'
    `;

    if (Number(tableCheck[0]?.count ?? 0n) === 0) return safeZeroResponse();

    // ✅ Today queued = queues created today (Manila day)
    const queuedResult = await prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(*)::bigint AS count
      FROM "queues"
      WHERE "CreatedDateTime" >= ${startManila}
        AND "CreatedDateTime" <= ${endManila}
    `;
    const todayQueued = Number(queuedResult[0]?.count ?? 0n);

    // ✅ Today missed = marked missed today (Missed = 1) created today
    const missedResult = await prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(*)::bigint AS count
      FROM "queues"
      WHERE "Missed" = 1
        AND "CreatedDateTime" >= ${startManila}
        AND "CreatedDateTime" <= ${endManila}
    `;
    const todayMissed = Number(missedResult[0]?.count ?? 0n);

    // ✅ Today served = calls made today
    const servedTodayResult = await prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(*)::bigint AS count
      FROM "calls"
      WHERE "CalledDateTime" >= ${startManila}
        AND "CalledDateTime" <= ${endManila}
    `;
    const todayServed = Number(servedTodayResult[0]?.count ?? 0n);

    // ✅ Total served (all time) = total calls
    const totalServedResult = await prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(*)::bigint AS count
      FROM "calls"
    `;
    const totalServed = Number(totalServedResult[0]?.count ?? 0n);

    // ✅ Active queue = waiting today (not missed + not called)
    const activeResult = await prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT COUNT(*)::bigint AS count
      FROM "queues" q
      LEFT JOIN "calls" c ON q."QueueID" = c."QueueID"
      WHERE q."CreatedDateTime" >= ${startManila}
        AND q."CreatedDateTime" <= ${endManila}
        AND q."Missed" = 0
        AND c."CallID" IS NULL
    `;
    const activeQueue = Number(activeResult[0]?.count ?? 0n);

    return NextResponse.json({
      todayQueued,
      todayMissed,
      todayServed,
      totalServed,
      activeQueue,
      asOf: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error("🚨 Dashboard API ERROR:", err?.message || err);
    return safeZeroResponse();
  }
}
