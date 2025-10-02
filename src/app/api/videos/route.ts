// src/app/api/videos/route.ts
import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import type { RowDataPacket } from "mysql2";

// ✅ GET /api/videos
export async function GET() {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(`
      SELECT id, title, url, isLoop, isSelected 
      FROM videos 
      ORDER BY id DESC
    `);

    return NextResponse.json({ videos: rows });
  } catch (err) {
    console.error("Error fetching videos:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// ✅ PUT /api/videos → Update loop/selected OR reset mode
export async function PUT(req: Request) {
  try {
    const { id, loop, selected, reset } = await req.json();

    // Reset mode handler
    if (reset === "select") {
      await pool.query(`UPDATE videos SET isSelected = 0`);
      return NextResponse.json({ success: true });
    }
    if (reset === "loop") {
      await pool.query(`UPDATE videos SET isLoop = 0`);
      return NextResponse.json({ success: true });
    }

    if (!id) {
      return NextResponse.json({ error: "Video ID required" }, { status: 400 });
    }

    if (selected) {
      // If selecting a video, unselect others
      await pool.query(`UPDATE videos SET isSelected = 0`);
    }

    await pool.query(
      `UPDATE videos SET isLoop = ?, isSelected = ? WHERE id = ?`,
      [loop ? 1 : 0, selected ? 1 : 0, id]
    );

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Error updating video:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// ✅ DELETE /api/videos
export async function DELETE(req: Request) {
  try {
    const { id } = await req.json();
    if (!id) {
      return NextResponse.json({ error: "Video ID required" }, { status: 400 });
    }

    await pool.query(`DELETE FROM videos WHERE id = ?`, [id]);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Error deleting video:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
