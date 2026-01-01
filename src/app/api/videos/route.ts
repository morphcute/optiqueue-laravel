// src/app/api/videos/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// ✅ Force dynamic rendering - no caching
export const dynamic = 'force-dynamic';
export const revalidate = 0;

// ✅ GET /api/videos
export async function GET() {
  try {
    const videos = await prisma.video.findMany({
      select: {
        id: true,
        title: true,
        url: true,
        isLoop: true,
        isSelected: true,
      },
      orderBy: {
        id: 'desc'
      }
    });

    return NextResponse.json({ videos });
  } catch (err) {
    console.error("Error fetching videos:", err);
    return NextResponse.json(
      { 
        error: "Database error", 
        details: err instanceof Error ? err.message : String(err) 
      }, 
      { status: 500 }
    );
  }
}

// ✅ PUT /api/videos → Update loop/selected OR reset mode
export async function PUT(req: Request) {
  try {
    const { id, loop, selected, reset } = await req.json();

    // Reset mode handler
    if (reset === "select") {
      await prisma.video.updateMany({
        data: { isSelected: false }
      });
      return NextResponse.json({ success: true });
    }
    
    if (reset === "loop") {
      await prisma.video.updateMany({
        data: { isLoop: false }
      });
      return NextResponse.json({ success: true });
    }

    if (!id) {
      return NextResponse.json({ error: "Video ID required" }, { status: 400 });
    }

    // If selecting a video, unselect all others first
    if (selected) {
      await prisma.video.updateMany({
        data: { isSelected: false }
      });
    }

    // Update the specific video
    await prisma.video.update({
      where: { id: Number(id) },
      data: {
        isLoop: loop === true || loop === 1,
        isSelected: selected === true || selected === 1
      }
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Error updating video:", err);
    return NextResponse.json(
      { 
        error: "Database error", 
        details: err instanceof Error ? err.message : String(err) 
      }, 
      { status: 500 }
    );
  }
}

// ✅ DELETE /api/videos
export async function DELETE(req: Request) {
  try {
    const { id } = await req.json();
    
    if (!id) {
      return NextResponse.json({ error: "Video ID required" }, { status: 400 });
    }

    await prisma.video.delete({
      where: { id: Number(id) }
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Error deleting video:", err);
    return NextResponse.json(
      { 
        error: "Database error", 
        details: err instanceof Error ? err.message : String(err) 
      }, 
      { status: 500 }
    );
  }
}