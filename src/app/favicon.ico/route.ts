import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const origin = new URL(req.url).origin;

  const settings = await prisma.loginSettings
    .findUnique({ where: { id: 1 } })
    .catch(() => null);

  const faviconUrl = settings?.faviconUrl?.trim();
  if (faviconUrl) {
    if (faviconUrl.startsWith("/")) {
      return new Response(null, {
        status: 307,
        headers: {
          Location: new URL(faviconUrl, origin).toString(),
          "Cache-Control": "no-store",
        },
      });
    }

    try {
      const upstream = await fetch(faviconUrl, { cache: "no-store" });
      if (upstream.ok) {
        const body = await upstream.arrayBuffer();
        return new Response(body, {
          status: 200,
          headers: {
            "Content-Type": upstream.headers.get("content-type") || "image/png",
            "Cache-Control": "no-store",
          },
        });
      }
    } catch {
      return new Response(null, {
        status: 307,
        headers: {
          Location: new URL("/icon", origin).toString(),
          "Cache-Control": "no-store",
        },
      });
    }
  }

  return new Response(null, {
    status: 307,
    headers: {
      Location: new URL("/icon", origin).toString(),
      "Cache-Control": "no-store",
    },
  });
}
