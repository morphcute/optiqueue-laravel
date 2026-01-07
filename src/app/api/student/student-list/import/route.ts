// src/app/api/student/student-list/import/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const { students } = await req.json();

    if (!Array.isArray(students) || students.length === 0) {
      return NextResponse.json(
        { error: "Invalid data format" },
        { status: 400 },
      );
    }

    // Basic validation
    for (const student of students) {
      if (!student.fullName || !student.birthday || !student.aid) {
        return NextResponse.json(
          { error: "Missing required fields: fullName, birthday, aid" },
          { status: 400 },
        );
      }
    }

    let imported = 0;

    for (const student of students) {
      // student.birthday is "YYYY-MM-DD" from client
      const birthday = new Date(student.birthday);

      if (isNaN(birthday.getTime())) {
        return NextResponse.json(
          {
            error: `Invalid birthday for AID ${student.aid}: ${student.birthday}`,
          },
          { status: 400 },
        );
      }

      await prisma.studentList.upsert({
        where: { aid: student.aid },
        update: {
          fullName: student.fullName,
          birthday,
          status: student.status || "active",
        },
        create: {
          fullName: student.fullName,
          birthday,
          aid: student.aid,
          status: student.status || "active",
        },
      });

      imported++;
    }

    return NextResponse.json({ success: true, imported });
  } catch (error) {
    console.error("Import error:", error);
    return NextResponse.json(
      { error: "Failed to import students" },
      { status: 500 },
    );
  }
}
