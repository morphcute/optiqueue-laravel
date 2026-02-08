// src/app/api/developer/licenses/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export const dynamic = "force-dynamic";

// 🔒 SECURITY: Double-Layer Protection
// 1. Must be the License Server (Environment Variable)
// 2. Must be the Master Admin (Hardcoded Email)
const isLicenseServer = process.env.IS_LICENSE_SERVER === "true";
const MASTER_ADMIN_EMAIL = "evangelistakimlester@gmail.com"; 

export async function GET(req: NextRequest) {
  // 1. Check Env Var
  if (!isLicenseServer) {
    return NextResponse.json({ status: "error", message: "Not authorized (Server)" }, { status: 403 });
  }

  // 2. Check User Session
  const session = await getServerSession(authOptions);
  if (!session || session.user?.email !== MASTER_ADMIN_EMAIL) {
    return NextResponse.json({ status: "error", message: "Not authorized (User)" }, { status: 403 });
  }

  try {
    const licenses = await prisma.issuedLicense.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ status: "success", licenses });
  } catch (error) {
    return NextResponse.json({ status: "error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  // 1. Check Env Var
  if (!isLicenseServer) {
    return NextResponse.json({ status: "error", message: "Not authorized (Server)" }, { status: 403 });
  }

  // 2. Check User Session
  const session = await getServerSession(authOptions);
  if (!session || session.user?.email !== MASTER_ADMIN_EMAIL) {
    return NextResponse.json({ status: "error", message: "Not authorized (User)" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { planType, daysValid, email } = body;

    // Generate random secure key
    const random = crypto.randomBytes(8).toString("hex").toUpperCase();
    const key = `OQ-${planType.toUpperCase()}-${random}`;

    const newLicense = await prisma.issuedLicense.create({
      data: {
        key,
        planType,
        daysValid: Number(daysValid),
        clientEmail: email,
      },
    });

    return NextResponse.json({ status: "success", license: newLicense });
  } catch (error) {
    return NextResponse.json({ status: "error" }, { status: 500 });
  }
}
