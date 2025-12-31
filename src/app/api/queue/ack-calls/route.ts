import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

interface AcknowledgeRequestBody {
  callIds?: unknown;
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({} as AcknowledgeRequestBody));
    
    const callIds: number[] = Array.isArray(body?.callIds)
      ? body.callIds.map((x: any) => Number(x)).filter((n: number) => Number.isFinite(n))
      : [];

    const resHeaders = { "Cache-Control": "no-store, max-age=0" };

    if (callIds.length === 0) {
      return NextResponse.json(
        { status: "success", updated: 0 },
        { status: 200, headers: resHeaders }
      );
    }

    // ✅ Works even if Prisma schema/types are not updated yet
    const updated = await prisma.$executeRaw`
      UPDATE calls
      SET AnnouncedDateTime = NOW()
      WHERE CallID IN (${Prisma.join(callIds)})
        AND AnnouncedDateTime IS NULL
    `;

    return NextResponse.json(
      { status: "success", updated: Number(updated) },
      { status: 200, headers: resHeaders }
    );
  } catch (error) {
    console.error("Error acknowledging calls:", error);
    return NextResponse.json(
      { status: "error", message: "Failed to acknowledge calls" },
      { status: 500, headers: { "Cache-Control": "no-store, max-age=0" } }
    );
  }
}