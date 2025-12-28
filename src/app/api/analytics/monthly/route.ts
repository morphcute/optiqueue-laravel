import { NextResponse } from "next/server";
import pool from "@/lib/db";
import { RowDataPacket } from "mysql2";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const year = searchParams.get("year") || new Date().getFullYear();

    // Get data from database
    const [rows] = await pool.query<RowDataPacket[]>(
      `
      SELECT 
        MONTH(CreatedDateTime) as month_num,
        COUNT(*) as count
      FROM queues
      WHERE YEAR(CreatedDateTime) = ?
      GROUP BY MONTH(CreatedDateTime)
      ORDER BY MONTH(CreatedDateTime) ASC
    `,
      [year]
    );

    // All 12 months
    const months = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ];

    // Create complete data with all 12 months
    const completeData = months.map((month, index) => {
      const found = rows.find((r) => r.month_num === index + 1);
      return {
        month,
        month_num: index + 1,
        count: found ? found.count : 0,
      };
    });

    return NextResponse.json({ data: completeData, year });
  } catch (error) {
    console.error("Error fetching monthly analytics:", error);
    return NextResponse.json(
      { error: "Failed to fetch analytics" },
      { status: 500 }
    );
  }
}
