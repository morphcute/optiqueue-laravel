import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/departments
export async function GET() {
  try {
    const departments = await prisma.department.findMany();
    return NextResponse.json({ departments });
  } catch (err) {
    console.error("Error fetching departments:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// POST /api/departments
export async function POST(request: Request) {
  try {
    const { name } = await request.json();

    if (!name || name.trim() === "") {
      return NextResponse.json(
        { error: "Department name is required" },
        { status: 400 }
      );
    }

    // check if name already exists
    const existing = await prisma.department.findFirst({
      where: { name },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Department name has already been taken" },
        { status: 409 }
      );
    }

    // insert new department
    await prisma.department.create({
      data: {
        name,
        status: "Active",
        datecreated: new Date(),
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Error adding department:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
