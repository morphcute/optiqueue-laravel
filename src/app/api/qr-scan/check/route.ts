// app/api/qr-scan/check/route.ts
import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get("token");

    if (!token) {
      return NextResponse.json(
        { error: "Token is required" },
        { status: 400 }
      );
    }

    // Check if QR scan record exists and if it's been scanned
    const qrScan = await prisma.qrScan.findUnique({
      where: { token },
      select: {
        scanned: true,
        scanned_at: true,
      },
    });

    if (!qrScan) {
      return NextResponse.json(
        { scanned: false, message: "QR scan record not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      scanned: qrScan.scanned,
      scanned_at: qrScan.scanned_at,
    });
  } catch (error) {
    console.error("Error checking QR scan:", error);
    return NextResponse.json(
      { error: "Failed to check QR scan status" },
      { status: 500 }
    );
  }
}