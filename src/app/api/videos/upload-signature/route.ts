// ============================================
// FILE 3: src/app/api/videos/upload-signature/route.ts
// ============================================
import { NextResponse } from "next/server";
import cloudinary from "@/lib/cloudinary";

export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    const timestamp = Math.round(new Date().getTime() / 1000);
    
    const signature = cloudinary.utils.api_sign_request(
      {
        timestamp,
        folder: "video-advertisements",
      },
      process.env.CLOUDINARY_API_SECRET!
    );

    return NextResponse.json({
      signature,
      timestamp,
      cloudName: process.env.CLOUDINARY_CLOUD_NAME,
      apiKey: process.env.CLOUDINARY_API_KEY,
      folder: "video-advertisements",
    });
  } catch (err) {
    console.error("Error generating signature:", err);
    return NextResponse.json(
      { error: "Failed to generate upload signature" },
      { status: 500 }
    );
  }
}
