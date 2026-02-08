import { NextResponse } from "next/server";
import { getDisplayCalls } from "@/lib/queue-display";

export const dynamic = "force-dynamic";

// Store the last fetch time globally (for one-off GET requests)
let lastDisplayPageLoadTime: Date = new Date();

export async function GET() {
  try {
    const now = new Date();
    const uniqueCalls = await getDisplayCalls(lastDisplayPageLoadTime);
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
