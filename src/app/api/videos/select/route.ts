// ============================================
// FILE 2: src/app/api/videos/select/route.ts
// ============================================
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const videoId = searchParams.get("id");

    if (!videoId) {
      return NextResponse.json(
        { error: "Video ID required" },
        { status: 400 }
      );
    }

    const id = parseInt(videoId);

    // Check if video exists
    const videoExists = await prisma.video.findUnique({
      where: { id },
      select: { id: true, title: true }
    });

    if (!videoExists) {
      const allVideos = await prisma.video.findMany({
        select: { id: true, title: true, url: true }
      });

      return NextResponse.json(
        {
          error: `Video ID ${id} not found`,
          availableVideos: allVideos,
        },
        { status: 404 }
      );
    }

    // Deselect all, then select the requested one
    await prisma.video.updateMany({ data: { isSelected: false } });
    
    const video = await prisma.video.update({
      where: { id },
      data: { isSelected: true },
      select: {
        id: true,
        title: true,
        url: true,
        isLoop: true,
        isSelected: true
      }
    });

    return NextResponse.json({
      success: true,
      message: `Video "${video.title}" is now selected`,
      video: {
        id: video.id,
        title: video.title,
        url: video.url,
        isLoop: video.isLoop ? 1 : 0,
        isSelected: video.isSelected ? 1 : 0,
      }
    });
  } catch (err) {
    console.error("Error selecting video:", err);
    return NextResponse.json(
      { error: "Database error", details: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}