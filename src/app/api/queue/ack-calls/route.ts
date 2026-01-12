import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

interface AcknowledgeRequestBody {
  callIds?: unknown;
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({} as AcknowledgeRequestBody));
    
    // Convert input to array of numbers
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

    /**
     * ✅ FIX: Changed prisma.calls to prisma.call 
     * Matches your 'model Call' in schema.prisma
     */
    const result = await prisma.call.updateMany({
      where: {
        CallID: {
          in: callIds
        },
        AnnouncedDateTime: null
      },
      data: {
        AnnouncedDateTime: new Date()
      }
    });

    return NextResponse.json(
      { 
        status: "success", 
        updated: result.count 
      },
      { 
        status: 200, 
        headers: resHeaders 
      }
    );
  } catch (error: any) {
    console.error("Error acknowledging calls:", error);
    return NextResponse.json(
      { 
        status: "error", 
        message: "Failed to acknowledge calls",
        details: error.message 
      },
      { 
        status: 500, 
        headers: { "Cache-Control": "no-store, max-age=0" } 
      }
    );
  }
}