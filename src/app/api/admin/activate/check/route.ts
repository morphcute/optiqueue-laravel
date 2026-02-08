// src/app/api/admin/activate/check/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // Check if ANY active license exists
    const activeLicense = await prisma.license.findFirst({
      where: {
        isActive: true,
        // Check expiry if needed
        OR: [
          { expiresAt: null },
          { expiresAt: { gt: new Date() } }
        ]
      }
    });

    return NextResponse.json({ activated: !!activeLicense });
  } catch (error) {
    return NextResponse.json({ activated: false });
  }
}
