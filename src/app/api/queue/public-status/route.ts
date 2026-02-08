// src/app/api/queue/public-status/route.ts
import { NextResponse } from "next/server";
import { getPublicStatus } from "@/lib/public-queue-status";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getPublicStatus();
    return NextResponse.json(data, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  } catch (error) {
    console.error("Error fetching public queue status:", error);
    return NextResponse.json(
      { status: "error", message: "Failed to fetch queue status" },
      { status: 500 },
    );
  }
}
