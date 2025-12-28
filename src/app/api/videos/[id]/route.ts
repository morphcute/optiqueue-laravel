import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// ✅ GET /api/videos/[id]
export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  try {
    const rows = await prisma.$queryRaw<
      Array<{
        id: number;
        title: string;
        url: string;
        isLoop: number;
        isSelected: number;
      }>
    >`
      SELECT id, title, url, isLoop, isSelected 
      FROM videos 
      WHERE id = ${parseInt(id)}
    `;

    if (!rows || rows.length === 0) {
      return NextResponse.json({ error: "Video not found" }, { status: 404 });
    }

    return NextResponse.json({ video: rows[0] });
  } catch (err) {
    console.error("Error fetching video:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// ✅ PUT /api/videos/[id]
export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  try {
    const { title, loop, selected } = await req.json();

    if (selected) {
      await prisma.$executeRaw`UPDATE videos SET isSelected = 0`;
    }

    await prisma.$executeRaw`
      UPDATE videos 
      SET title = ${title}, isLoop = ${loop ? 1 : 0}, isSelected = ${selected ? 1 : 0} 
      WHERE id = ${parseInt(id)}
    `;

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Error updating video:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
