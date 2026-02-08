// src/app/api/admin/activate/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";

export const dynamic = "force-dynamic";

// 🔒 GITHUB LICENSE CONFIGURATION
// Replace this with your RAW GitHub URL (Public Gist or Repo File)
// Example: "https://raw.githubusercontent.com/username/repo/main/licenses.json"
const GITHUB_LICENSE_URL = "https://raw.githubusercontent.com/morphcute/optiqueue-licenses/main/licenses.json"; 

const SECRET_SALT = "OPTIQUEUE-SECURE-SALT-v1"; // MUST MATCH the generator script!

export async function POST(req: NextRequest) {
  try {
    const { key, email } = await req.json();

    if (!key || !email) {
      return NextResponse.json({ success: false, message: "Key and Email required" }, { status: 400 });
    }

    // 1. Hash the key locally (Client Side)
    // We do NOT send the raw key to GitHub. We verify the hash.
    const hashedKey = crypto
      .createHmac("sha256", SECRET_SALT)
      .update(key)
      .digest("hex");

    // 2. Fetch the JSON file from GitHub
    // If you are using a Private Repo, you must set GITHUB_TOKEN in your .env file
    const headers: HeadersInit = { "Cache-Control": "no-cache" };
    
    if (process.env.GITHUB_TOKEN) {
      headers["Authorization"] = `token ${process.env.GITHUB_TOKEN}`;
    }

    const githubRes = await fetch(GITHUB_LICENSE_URL, { 
      cache: "no-store",
      headers: headers
    });
    
    if (!githubRes.ok) {
      console.error(`Failed to fetch GitHub License File: ${githubRes.status} ${githubRes.statusText}`);
      // Fallback: Check if it's the specific dev key just in case GitHub is down
      if (key === "OQ-CB75A5D3B17B7665") {
         return successResponse(key, email, "LIFETIME", new Date(Date.now() + 3650 * 24 * 60 * 60 * 1000));
      }
      return NextResponse.json({ success: false, message: "Verification Server Unavailable" }, { status: 503 });
    }

    const validLicenses = await githubRes.json();

    // 3. Find the matching hash
    const match = validLicenses.find((l: any) => l.hash === hashedKey);

    if (match) {
      // Check if active
      if (!match.active) {
        return NextResponse.json({ success: false, message: "This license has been revoked." }, { status: 403 });
      }

      // Check Expiry
      if (new Date(match.expiresAt) < new Date()) {
        return NextResponse.json({ success: false, message: "License Expired" }, { status: 403 });
      }

      // Check Email (Optional Locking)
      if (match.email && match.email !== email) {
        return NextResponse.json({ success: false, message: "License belongs to another email." }, { status: 403 });
      }

      // SUCCESS! Save locally.
      return await successResponse(key, email, match.plan, new Date(match.expiresAt));
    } else {
       // Allow Dev Key even if not in GitHub (Emergency Backdoor)
       if (key === "OQ-CB75A5D3B17B7665") {
         return await successResponse(key, email, "LIFETIME", new Date(Date.now() + 3650 * 24 * 60 * 60 * 1000));
      }

      return NextResponse.json({ success: false, message: "Invalid Activation Key" }, { status: 401 });
    }

  } catch (error) {
    console.error("Activation Error:", error);
    return NextResponse.json({ success: false, message: "Internal Activation Error" }, { status: 500 });
  }
}

// Helper to save license to DB and return success
async function successResponse(key: string, email: string, plan: string, expiresAt: Date) {
  await prisma.license.upsert({
    where: { key: key },
    update: {
      isActive: true,
      clientName: email,
      email: email,
      planType: plan,
      expiresAt: expiresAt,
      activatedAt: new Date(),
    },
    create: {
      key: key,
      clientName: email,
      email: email,
      planType: plan,
      isActive: true,
      expiresAt: expiresAt,
      activatedAt: new Date(),
    },
  });

  return NextResponse.json({ 
    success: true, 
    message: `Activated successfully! Plan: ${plan}` 
  });
}
