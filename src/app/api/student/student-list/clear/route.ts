// src/app/api/student-list/clear/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function DELETE() {
  try {
    await prisma.studentList.deleteMany({});
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Clear error:", error);
    return NextResponse.json(
      { error: "Failed to clear student list" },
      { status: 500 }
    );
  }
}
