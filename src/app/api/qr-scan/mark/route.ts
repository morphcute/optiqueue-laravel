import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { token } = body as { token?: string };

    if (!token) {
      return NextResponse.json(
        { error: "Token is required" },
        { status: 400 },
      );
    }

    const existingQrScan = await prisma.qrScan.findUnique({
      where: { token },
    });

    let alreadyScanned = false;
    let scanned = false;

    if (!existingQrScan) {
      const created = await prisma.qrScan.create({
        data: {
          token,
          scanned: true,
          scanned_at: new Date(),
        },
      });
      scanned = created.scanned;
    } else if (!existingQrScan.scanned) {
      const updated = await prisma.qrScan.update({
        where: { token },
        data: {
          scanned: true,
          scanned_at: new Date(),
        },
      });
      scanned = updated.scanned;
    } else {
      alreadyScanned = true;
      scanned = true;
    }

    return NextResponse.json({
      success: true,
      alreadyScanned,
      scanned,
      message: "QR code marked as scanned",
    });
  } catch (error) {
    console.error("Error marking QR scan:", error);
    return NextResponse.json(
      { error: "Failed to mark QR scan" },
      { status: 500 },
    );
  }
}
