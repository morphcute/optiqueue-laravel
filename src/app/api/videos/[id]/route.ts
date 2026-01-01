// src/app/api/videos/[id]/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = 'force-dynamic';

// ✅ GET /api/videos/[id]
export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const videoId = parseInt(id);

    if (isNaN(videoId)) {
      return NextResponse.json(
        { error: "Invalid video ID" },
        { status: 400 }
      );
    }

    const video = await prisma.video.findUnique({
      where: { id: videoId },
      select: {
        id: true,
        title: true,
        url: true,
        isLoop: true,
        isSelected: true,
      }
    });

    if (!video) {
      return NextResponse.json(
        { error: "Video not found" },
        { status: 404 }
      );
    }

    // Convert boolean to number for frontend
    return NextResponse.json({
      video: {
        id: video.id,
        title: video.title,
        url: video.url,
        isLoop: video.isLoop ? 1 : 0,
        isSelected: video.isSelected ? 1 : 0,
      }
    });
  } catch (err) {
    console.error("Error fetching video:", err);
    return NextResponse.json(
      { error: "Database error", details: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}

// ✅ PUT /api/videos/[id]
export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const videoId = parseInt(id);

    if (isNaN(videoId)) {
      return NextResponse.json(
        { error: "Invalid video ID" },
        { status: 400 }
      );
    }

    const { title, loop, selected } = await req.json();

    if (!title || !title.trim()) {
      return NextResponse.json(
        { error: "Title is required" },
        { status: 400 }
      );
    }

    // If setting this video as selected, unselect all others first
    if (selected === true || selected === 1) {
      await prisma.video.updateMany({
        data: { isSelected: false }
      });
    }

    // Update the video
    const updatedVideo = await prisma.video.update({
      where: { id: videoId },
      data: {
        title: title.trim(),
        isLoop: loop === true || loop === 1,
        isSelected: selected === true || selected === 1
      },
      select: {
        id: true,
        title: true,
        url: true,
        isLoop: true,
        isSelected: true,
      }
    });

    // Convert boolean to number for frontend
    return NextResponse.json({
      success: true,
      video: {
        id: updatedVideo.id,
        title: updatedVideo.title,
        url: updatedVideo.url,
        isLoop: updatedVideo.isLoop ? 1 : 0,
        isSelected: updatedVideo.isSelected ? 1 : 0,
      }
    });
  } catch (err) {
    console.error("Error updating video:", err);
    return NextResponse.json(
      { error: "Database error", details: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}