// app/api/qr-scan/create/route.ts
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

    // Check if QR scan record already exists
    const existingQrScan = await prisma.qrScan.findUnique({
      where: { token },
    });

    if (existingQrScan) {
      return NextResponse.json({
        success: true,
        message: "QR scan record already exists",
        existed: true,
      });
    }

    // Create new QR scan record
    await prisma.qrScan.create({
      data: {
        token,
        scanned: false,
        scanned_at: null,
      },
    });

    return NextResponse.json({
      success: true,
      message: "QR scan record created",
      existed: false,
    });
  } catch (error) {
    console.error("Error creating QR scan record:", error);
    return NextResponse.json(
      { error: "Failed to create QR scan record" },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}