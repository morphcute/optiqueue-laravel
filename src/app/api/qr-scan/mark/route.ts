// app/api/qr-scan/mark/route.ts
import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { token } = body;

    if (!token) {
      return NextResponse.json(
        { error: "Token is required" },
        { status: 400 }
      );
    }

    // Check if QR scan record exists
    const existingQrScan = await prisma.qrScan.findUnique({
      where: { token },
    });

    if (!existingQrScan) {
      // Create new QR scan record if it doesn't exist
      await prisma.qrScan.create({
        data: {
          token,
          scanned: true,
          scanned_at: new Date(),
        },
      });
    } else if (!existingQrScan.scanned) {
      // Update existing record to mark as scanned
      await prisma.qrScan.update({
        where: { token },
        data: {
          scanned: true,
          scanned_at: new Date(),
        },
      });
    }

    return NextResponse.json({
      success: true,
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