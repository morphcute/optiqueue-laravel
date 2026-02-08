import { ImageResponse } from "next/og";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const size = {
  width: 32,
  height: 32,
};

export const contentType = "image/png";

export default async function Icon() {
  const settings = await prisma.loginSettings
    .findUnique({ where: { id: 1 } })
    .catch(() => null);

  const faviconUrl = settings?.faviconUrl?.trim();
  const primaryColor = settings?.primaryColor?.trim() || "#7f1d1d";

  if (faviconUrl) {
    return new Response(null, {
      status: 307,
      headers: {
        Location: faviconUrl,
        "Cache-Control": "no-store",
      },
    });
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: primaryColor,
          color: "white",
          fontSize: 16,
          fontWeight: 800,
          fontFamily:
            "system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif",
        }}
      >
        OQ
      </div>
    ),
    {
      width: size.width,
      height: size.height,
    }
  );
}
