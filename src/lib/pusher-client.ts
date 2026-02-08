"use client";

import Pusher from "pusher-js";

const key = process.env.NEXT_PUBLIC_PUSHER_KEY;
const cluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER || "us2";

let client: Pusher | null = null;

/**
 * Get Pusher client (singleton). Returns null if env is not configured.
 */
export function getPusherClient(): Pusher | null {
  if (typeof window === "undefined") return null;
  if (!key) return null;
  if (!client) {
    client = new Pusher(key, {
      cluster,
      authEndpoint: "/api/chat/pusher-auth",
      auth: {
        headers: { "Content-Type": "application/json" },
      },
    });
  }
  return client;
}

export function isPusherClientEnabled(): boolean {
  return typeof key === "string" && key.length > 0;
}
