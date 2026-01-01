// app/api/qr-scan/mark/route.ts
import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { token } = body as { token?: string };

    if (!token) {
      return NextResponse.json(
        { error: "Token is required" },
        { status: 400 }
      );
    }

    const existingQrScan = await prisma.qrScan.findUnique({
      where: { token },
    });

    let alreadyScanned = false;

    if (!existingQrScan) {
      // First time: create record and mark scanned
      await prisma.qrScan.create({
        data: {
          token,
          scanned: true,
          scanned_at: new Date(),
        },
      });
    } else if (!existingQrScan.scanned) {
      // Not yet scanned: mark as scanned
      await prisma.qrScan.update({
        where: { token },
        data: {
          scanned: true,
          scanned_at: new Date(),
        },
      });
    } else {
      // Was scanned earlier
      alreadyScanned = true;
    }

    return NextResponse.json({
      success: true,
      alreadyScanned,
      message: "QR code marked as scanned",
    });
  } catch (error) {
    console.error("Error marking QR scan:", error);
    return NextResponse.json(
      { error: "Failed to mark QR scan" },
      { status: 500 }
    );
  }
}
