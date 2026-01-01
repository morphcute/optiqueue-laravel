// ============================================
// FILE 4: src/app/api/videos/save/route.ts
// ============================================
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const { title, url, loop } = await req.json();

    if (!title || !url) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    if (!title.trim() || title.trim().length > 100) {
      return NextResponse.json(
        { error: "Title must be 1-100 characters" },
        { status: 400 }
      );
    }

    const video = await prisma.video.create({
      data: {
        title: title.trim(),
        url: url,
        isLoop: loop === true,
        isSelected: false,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Video saved successfully",
      video,
    });
  } catch (err) {
    console.error("Error saving video:", err);
    return NextResponse.json(
      { error: "Failed to save video" },
      { status: 500 }
    );
  }
}