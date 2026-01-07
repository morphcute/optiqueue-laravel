import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Await params in Next.js 15+
    const { id } = await params;
    const userId = parseInt(id, 10);

    if (isNaN(userId)) {
      return NextResponse.json(
        { error: "Invalid user ID" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { name, username, email, student_id, status, password } = body;

    if (!name || !username || !email || !status) {
      return NextResponse.json(
        { error: "All required fields must be filled" },
        { status: 400 }
      );
    }

    // Check if user exists and is a student
    const existingUser = await prisma.user.findUnique({
      where: { UserID: userId },
    });

    if (!existingUser || existingUser.Role !== "Student") {
      return NextResponse.json(
        { error: "Student not found" },
        { status: 404 }
      );
    }

    const updateData: any = {
      Name: name,
      Username: username,
      Email: email,
      student_id: student_id || null,
      status,
    };

    // Only update password if provided
    if (password && password.trim()) {
      updateData.Password = await bcrypt.hash(password, 10);
    }

    const updatedUser = await prisma.user.update({
      where: { UserID: userId },
      data: updateData,
    });

    return NextResponse.json({
      success: true,
      message: "Student updated successfully",
      user: {
        UserID: updatedUser.UserID,
        Name: updatedUser.Name,
        Email: updatedUser.Email,
      },
    });
  } catch (err) {
    console.error("Error updating student:", err);
    return NextResponse.json(
      { error: "Failed to update student" },
      { status: 500 }
    );
  }
}
