// ============================================
// src/app/api/videos/upload/route.ts
// ============================================
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { promises as fs } from "fs";
import path from "path";
import { v4 as uuidv4 } from "uuid";

// ✅ Increase body size limit for Vercel (50MB)
export const config = {
  api: {
    bodyParser: {
      sizeLimit: "50mb",
    },
  },
};

export async function POST(req: Request) {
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

    // ✅ Validate file size (max 100MB)
    const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "File size exceeds 100MB limit" },
        { status: 413 }
      );
    }

    // ✅ Validate file type
    const validTypes = ["video/mp4", "video/webm", "video/quicktime", "video/mpeg"];
    if (!validTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "Invalid video format. Allowed: MP4, WebM, MOV, MPEG" },
        { status: 400 }
      );
    }

    // save file to /public/uploads/videos
    const bytes = Buffer.from(await file.arrayBuffer());
    const uploadDir = path.join(process.cwd(), "public", "uploads", "videos");
    await fs.mkdir(uploadDir, { recursive: true });

    const fileName = `${uuidv4()}-${file.name}`;
    const filePath = path.join(uploadDir, fileName);
    await fs.writeFile(filePath, bytes);

    const url = `/uploads/videos/${fileName}`;

    // ✅ Insert video with Prisma
    await prisma.$executeRaw`
      INSERT INTO videos (title, url, isLoop, isSelected) 
      VALUES (${title}, ${url}, ${loop ? 1 : 0}, 0)
    `;

    return NextResponse.json({ success: true, message: "Video uploaded successfully" });
  } catch (err: any) {
    console.error("Upload error:", err);
    
    // Handle specific errors
    if (err.message?.includes("413")) {
      return NextResponse.json(
        { error: "File too large. Maximum 100MB allowed." },
        { status: 413 }
      );
    }

    return NextResponse.json(
      { error: "Upload failed. Please try again." },
      { status: 500 }
    );
  }
}