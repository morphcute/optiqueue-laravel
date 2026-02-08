// src/app/api/developer/licenses/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";

export const dynamic = "force-dynamic";

// Only the Master Server (optiqueue.online) should be able to generate/view licenses.
// Clients (kyu.online) should NOT have access to this API even if they have the code.
const isLicenseServer = process.env.IS_LICENSE_SERVER === "true";

export async function GET(req: NextRequest) {
  if (!isLicenseServer) {
    return NextResponse.json({ status: "error", message: "Not authorized" }, { status: 403 });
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
  if (!isLicenseServer) {
    return NextResponse.json({ status: "error", message: "Not authorized" }, { status: 403 });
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
