// ============================================
// src/app/api/videos/upload/route.ts - NETLIFY
// ============================================
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { v4 as uuidv4 } from "uuid";

// ✅ Configure for Netlify (26 second max)
export const config = {
  maxDuration: 26,
};

export async function POST(req: Request): Promise<Response> {
  try {
    // ✅ Check content length
    const contentLength = req.headers.get("content-length");
    if (contentLength) {
      const bytes = parseInt(contentLength);
      const mb = bytes / 1024 / 1024;
      
      // Netlify supports 25MB
      if (mb > 20) {
        return NextResponse.json(
          { error: `File too large (${mb.toFixed(1)}MB). Max 20MB allowed.` },
          { status: 413 }
        );
      }
    }

    const formData = await req.formData();
    const title = formData.get("title") as string;
    const file = formData.get("file") as File;
    const loop = formData.get("loop") === "true";

    if (!title || !file) {
      return NextResponse.json(
        { error: "Missing fields" },
        { status: 400 }
      );
    }

    // ✅ File size check (20MB for Netlify)
    const MAX_FILE_SIZE = 20 * 1024 * 1024;
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: `File too large (${(file.size / 1024 / 1024).toFixed(1)}MB). Max 20MB allowed.` },
        { status: 413 }
      );
    }

    // ✅ Validate file type
    const validTypes = ["video/mp4", "video/webm", "video/quicktime", "video/mpeg"];
    if (!validTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "Invalid format. Allowed: MP4, WebM, MOV, MPEG" },
        { status: 400 }
      );
    }

    // ✅ Validate title
    if (!title.trim() || title.trim().length > 100) {
      return NextResponse.json(
        { error: "Title must be 1-100 characters" },
        { status: 400 }
      );
    }

    try {
      // Create upload directory
      const uploadDir = path.join(process.cwd(), "public", "uploads", "videos");
      await mkdir(uploadDir, { recursive: true });

      // Generate filename
      const fileName = `${uuidv4()}-${file.name}`;
      const filePath = path.join(uploadDir, fileName);

      // Convert file to buffer and save
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      
      // Write file
      await writeFile(filePath, buffer);

      const url = `/uploads/videos/${fileName}`;

      // Save to database
      await prisma.$executeRaw`
        INSERT INTO videos (title, url, isLoop, isSelected) 
        VALUES (${title}, ${url}, ${loop ? 1 : 0}, 0)
      `;

      return NextResponse.json({
        success: true,
        message: "Video uploaded successfully",
      });
    } catch (fileErr: any) {
      console.error("File operation error:", fileErr);
      return NextResponse.json(
        { error: "Failed to save video file" },
        { status: 500 }
      );
    }
  } catch (err: any) {
    console.error("Upload error:", err);
    
    if (err.message?.includes("413") || err.message?.includes("payload")) {
      return NextResponse.json(
        { error: "File too large. Maximum 20MB allowed." },
        { status: 413 }
      );
    }

    return NextResponse.json(
      { error: "Server error. Please try again." },
      { status: 500 }
    );
  }
}