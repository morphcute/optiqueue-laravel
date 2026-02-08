import Pusher from "pusher";

const env = process.env;

function getPusher(): Pusher | null {
  const appId = env.PUSHER_APP_ID;
  const key = env.PUSHER_KEY;
  const secret = env.PUSHER_SECRET;
  const cluster = env.PUSHER_CLUSTER || "us2";
  if (!appId || !key || !secret) return null;
  return new Pusher({
    appId,
    key,
    secret,
    cluster,
    useTLS: true,
  });
}

let cached: Pusher | null = null;

/**
 * Get Pusher server instance (cached). Returns null if env is not configured.
 */
export function getPusherServer(): Pusher | null {
  if (cached === null) cached = getPusher();
  return cached;
}

export function isPusherEnabled(): boolean {
  return getPusherServer() !== null;
}
