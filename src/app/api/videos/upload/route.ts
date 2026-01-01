// ============================================
// src/app/api/videos/upload/route.ts - CLOUDINARY
// ============================================
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import cloudinary from "@/lib/cloudinary";

export const config = {
  maxDuration: 60,
};

export async function POST(req: Request): Promise<Response> {
  try {
    const formData = await req.formData();
    const title = formData.get("title") as string;
    const file = formData.get("file") as File;
    const loop = formData.get("loop") === "true";

    // Validation
    if (!title || !file) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Validate file type
    const validTypes = ["video/mp4", "video/webm", "video/quicktime", "video/mpeg"];
    if (!validTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "Invalid format. Allowed: MP4, WebM, MOV, MPEG" },
        { status: 400 }
      );
    }

    // Validate title
    if (!title.trim() || title.trim().length > 100) {
      return NextResponse.json(
        { error: "Title must be 1-100 characters" },
        { status: 400 }
      );
    }

    // Convert file to buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Upload to Cloudinary
    const uploadResult = await new Promise<any>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          resource_type: "video",
          folder: "video-advertisements",
          format: "mp4",
          transformation: [
            {
              quality: "auto",
              fetch_format: "auto",
            }
          ],
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );

      uploadStream.end(buffer);
    });

    // Save to database with Cloudinary URL
    await prisma.video.create({
      data: {
        title: title,
        url: uploadResult.secure_url,
        isLoop: loop,
        isSelected: false,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Video uploaded successfully",
      data: {
        url: uploadResult.secure_url,
        public_id: uploadResult.public_id,
        duration: uploadResult.duration,
      },
    });

  } catch (err: any) {
    console.error("Upload error:", err);

    if (err.http_code === 413) {
      return NextResponse.json(
        { error: "File too large for your Cloudinary plan" },
        { status: 413 }
      );
    }

    return NextResponse.json(
      { error: err.message || "Server error. Please try again." },
      { status: 500 }
    );
  }
}