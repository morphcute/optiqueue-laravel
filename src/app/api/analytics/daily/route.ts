import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { RowDataPacket } from "mysql2";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const year = searchParams.get("year") || new Date().getFullYear();
    const week = searchParams.get("week") || getCurrentWeek();

    // Get data for specific week
    const [rows] = await pool.query<RowDataPacket[]>(
      `
      SELECT 
        DAYNAME(CreatedDateTime) as day,
        DATE(CreatedDateTime) as date,
        COUNT(*) as count
      FROM queues
      WHERE YEAR(CreatedDateTime) = ? 
        AND WEEK(CreatedDateTime, 1) = ?
      GROUP BY DATE(CreatedDateTime), DAYNAME(CreatedDateTime)
      ORDER BY DATE(CreatedDateTime) ASC
    `,
      [year, week]
    );

    return NextResponse.json({ data: rows, year, week });
  } catch (error) {
    console.error("Error fetching daily analytics:", error);
    return NextResponse.json(
      { error: "Failed to fetch analytics" },
      { status: 500 }
    );
  }
}

function getCurrentWeek() {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  const diff = now.getTime() - start.getTime();
  const oneWeek = 1000 * 60 * 60 * 24 * 7;
  return Math.floor(diff / oneWeek);
}
