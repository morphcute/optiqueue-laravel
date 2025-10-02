import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import type { RowDataPacket } from "mysql2";

// ✅ GET /api/videos/[id]
export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT id, title, url, isLoop, isSelected 
       FROM videos 
       WHERE id = ?`,
      [id]
    );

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
      await pool.query(`UPDATE videos SET isSelected = 0`);
    }

    await pool.query(
      `UPDATE videos SET title = ?, isLoop = ?, isSelected = ? WHERE id = ?`,
      [title, loop ? 1 : 0, selected ? 1 : 0, id]
    );

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Error updating video:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
