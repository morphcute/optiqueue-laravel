// src/app/api/videos/select/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// ✅ GET /api/videos/select?id=25 - Select a video by ID
export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const videoId = searchParams.get("id");

    if (!videoId) {
      return NextResponse.json(
        { error: "Video ID required in ?id=<videoId>" },
        { status: 400 }
      );
    }

    const id = parseInt(videoId);
    console.log("Selecting video ID:", id);

    // ✅ First check if video exists
    const checkVideo = await prisma.$queryRaw<Array<{ id: number }>>`
      SELECT id FROM videos WHERE id = ${id} LIMIT 1
    `;

    if (!checkVideo || checkVideo.length === 0) {
      // List all available videos
      const allVideos = await prisma.$queryRaw<
        Array<{
          id: number;
          title: string;
          url: string;
        }>
      >`SELECT id, title, url FROM videos`;

      return NextResponse.json(
        {
          error: `Video ID ${id} not found`,
          availableVideos: allVideos,
        },
        { status: 404 }
      );
    }

    // ✅ Deselect all videos first
    await prisma.$executeRaw`UPDATE videos SET isSelected = 0`;
    console.log("Deselected all videos");

    // ✅ Select the specified video
    await prisma.$executeRaw`UPDATE videos SET isSelected = 1 WHERE id = ${id}`;
    console.log("Selected video:", id);

    // ✅ Return updated video
    const video = await prisma.$queryRaw<
      Array<{
        id: number;
        title: string;
        url: string;
        isLoop: number;
        isSelected: number;
      }>
    >`SELECT id, title, url, isLoop, isSelected FROM videos WHERE id = ${id}`;

    return NextResponse.json({
      success: true,
      message: `Video "${video[0]?.title}" is now selected for display`,
      video: video[0],
    });
  } catch (err) {
    console.error("Error selecting video:", err);
    return NextResponse.json(
      { error: "Database error", details: String(err) },
      { status: 500 }
    );
  }
}