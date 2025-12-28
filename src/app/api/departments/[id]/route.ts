import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/departments/[id]
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    const department = await prisma.department.findUnique({
      where: { departmentId: parseInt(id) },
    });

    if (!department) {
      return NextResponse.json({ error: "Department not found" }, { status: 404 });
    }

    return NextResponse.json(department);
  } catch (err) {
    console.error("Error fetching department:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// PUT /api/departments/[id]
export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const { name, status } = body;

    await prisma.department.update({
      where: { departmentId: parseInt(id) },
      data: {
        name,
        status,
      },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Error updating department:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// DELETE /api/departments/[id]
export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    await prisma.department.delete({
      where: { departmentId: parseInt(id) },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Error deleting department:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
