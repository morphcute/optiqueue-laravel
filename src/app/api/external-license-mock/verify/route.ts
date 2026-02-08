// src/app/api/external-license-mock/verify/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// This simulates YOUR external website (e.g. https://my-license-server.com/api/verify)
// The developer (YOU) controls this logic remotely.

export async function POST(req: NextRequest) {
  try {
    const { key, email } = await req.json();

    console.log(`[LICENSE SERVER] Verifying key: ${key} for ${email}`);

    // 1. Check against the REAL IssuedLicense table (Your Remote DB)
    const issuedLicense = await prisma.issuedLicense.findUnique({
      where: { key },
    });

    if (issuedLicense) {
      // Check if already redeemed by someone else (optional protection)
      if (issuedLicense.isRedeemed && issuedLicense.redeemedBy !== email) {
        return NextResponse.json({
          valid: false,
          message: "This key has already been used by another account."
        }, { status: 401 });
      }

      // Mark as redeemed if it's the first time
      if (!issuedLicense.isRedeemed) {
        await prisma.issuedLicense.update({
          where: { id: issuedLicense.id },
          data: {
            isRedeemed: true,
            redeemedBy: email,
            redeemedAt: new Date(),
          }
        });
      }

      // Calculate expiration based on plan
      const expiresAt = new Date(Date.now() + issuedLicense.daysValid * 24 * 60 * 60 * 1000).toISOString();

      return NextResponse.json({
        valid: true,
        plan: issuedLicense.planType,
        expiresAt: expiresAt,
        message: `${issuedLicense.planType} License Verified`
      });
    }

    // 2. Legacy/Dev Keys (Fallback)
    if (key === "TRIAL-KEY-123") {
      return NextResponse.json({
        valid: true,
        plan: "TRIAL",
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        message: "Trial Activated"
      });
    }

    // Also accept the dev key we generated earlier
    if (key.startsWith("OQ-")) {
       return NextResponse.json({
        valid: true,
        plan: "LIFETIME", 
        expiresAt: new Date(Date.now() + 3650 * 24 * 60 * 60 * 1000).toISOString(), 
        message: "Developer License Verified"
      });
    }

    // Default: Invalid
    return NextResponse.json({
      valid: false,
      message: "Invalid Activation Key"
    }, { status: 401 });

  } catch (error) {
    console.error("License Server Error:", error);
    return NextResponse.json({ valid: false, message: "Server Error" }, { status: 500 });
  }
}
