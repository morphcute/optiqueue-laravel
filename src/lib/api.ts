// src/lib/api.ts
import "server-only";
import { headers } from "next/headers";

export type DashboardStats = {
  todayQueued: number;
  todayMissed: number;
  todayServed: number;
  totalServed: number;
  asOf: string;
};

// Build base URL dynamically for server-side fetch
function getProto(h: Headers) {
  return (
    h.get("x-forwarded-proto") ||
    (process.env.NODE_ENV === "development" ? "http" : "https")
  );
}

function getHost(h: Headers) {
  return h.get("x-forwarded-host") || h.get("host");
}

async function getBaseUrl() {
  const h = await headers();
  const host = getHost(h);
  if (!host) throw new Error("Missing host header");
  const proto = getProto(h);
  return `${proto}://${host}`;
}

export async function fetchDashboardStats(): Promise<DashboardStats> {
  // ✅ Prefer explicit base URL in env, fallback to dynamic
  const base =
    process.env.NEXT_PUBLIC_API_BASE_URL || (await getBaseUrl());

  const res = await fetch(`${base}/api/dashboard/stats`, {
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error("Failed to fetch dashboard stats");
  }

  return res.json();
}
