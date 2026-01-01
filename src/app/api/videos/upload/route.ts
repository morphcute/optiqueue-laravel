// ============================================
// src/app/api/videos/upload/route.ts
// ============================================
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { v4 as uuidv4 } from "uuid";

export async function POST(req: Request): Promise<Response> {
  try {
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

    // ✅ Strict file size limit for Hobby plan
    const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: `File too large (${(file.size / 1024 / 1024).toFixed(1)}MB). Max 25MB allowed.` },
        { status: 413 }
      );
    }

    // ✅ Validate file type
    const validTypes = ["video/mp4", "video/webm", "video/quicktime", "video/mpeg"];
    if (!validTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "Invalid format. Use: MP4, WebM, MOV, MPEG" },
        { status: 400 }
      );
    }

    // ✅ Validate title
    if (title.trim().length > 100) {
      return NextResponse.json(
        { error: "Title must be 100 characters or less" },
        { status: 400 }
      );
    }

    // Create upload directory
    const uploadDir = path.join(process.cwd(), "public", "uploads", "videos");
    await mkdir(uploadDir, { recursive: true });

    // Generate filename
    const fileName = `${uuidv4()}-${file.name}`;
    const filePath = path.join(uploadDir, fileName);

    // ✅ Convert file to buffer and save (Vercel compatible)
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    
    // Write file to disk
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
  } catch (err: any) {
    console.error("Upload error:", err);

    return NextResponse.json(
      { error: "Server error. Please try again." },
      { status: 500 }
    );
  }
}