import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const year = Number(searchParams.get("year")) || new Date().getFullYear();

    // Fetch all queue records for the year (UTC)
    // Since CreatedDateTime is stored in UTC, filter accordingly
    const allRows = await prisma.queue.findMany({
      where: {
        CreatedDateTime: {
          gte: new Date(Date.UTC(year, 0, 1, 0, 0, 0)),
          lt: new Date(Date.UTC(year + 1, 0, 1, 0, 0, 0)),
        },
      },
      select: {
        CreatedDateTime: true,
      },
    });

    // Convert UTC to Asia/Manila and group by month
    const monthlyCounts = new Map<number, number>();

    allRows.forEach((row: { CreatedDateTime: Date }) => {
      // Convert UTC to Asia/Manila (+08:00)
      const manilaDate = new Date(
        row.CreatedDateTime.toLocaleString("en-US", {
          timeZone: "Asia/Manila",
        })
      );

      const month = manilaDate.getMonth() + 1; // 1-12
      monthlyCounts.set(month, (monthlyCounts.get(month) ?? 0) + 1);
    });

    const months = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December"
    ];

    const completeData = months.map((month, index) => ({
      month,
      month_num: index + 1,
      count: monthlyCounts.get(index + 1) ?? 0,
    }));

    return NextResponse.json({
      year,
      data: completeData,
    });

  } catch (error) {
    console.error("Monthly analytics error:", error);
    return NextResponse.json(
      { error: "Failed to fetch analytics" },
      { status: 500 }
    );
  }
}