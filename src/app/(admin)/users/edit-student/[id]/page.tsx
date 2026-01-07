// src/app/users/edit-student/[id]/page.tsx
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import StudentEditForm from "@/components/users/student-edit-form";

export default async function EditStudentPage({
  params,
}: {
  params: { id: string };
}) {
  const userId = parseInt(params.id, 10);

  if (isNaN(userId)) {
    notFound();
  }

  const user = await prisma.user.findUnique({
    where: { UserID: userId },
    select: {
      UserID: true,
      Name: true,
      Username: true,
      Email: true,
      Role: true,
      status: true,
      student_id: true,
    },
  });

  if (!user || user.Role !== "Student") {
    notFound();
  }

  async function updateStudent(formData: FormData) {
    "use server";

    const name = formData.get("name") as string;
    const username = formData.get("username") as string;
    const email = formData.get("email") as string;
    const studentId = formData.get("student_id") as string;
    const status = formData.get("status") as string;
    const password = formData.get("password") as string;

    if (!name || !username || !email || !status) {
      return { error: "All required fields must be filled" };
    }

    try {
      const updateData: any = {
        Name: name,
        Username: username,
        Email: email,
        student_id: studentId || null,
        status,
      };

      // Only update password if provided
      if (password && password.trim()) {
        const bcrypt = await import("bcryptjs");
        updateData.Password = await bcrypt.hash(password, 10);
      }

      await prisma.user.update({
        where: { UserID: userId },
        data: updateData,
      });

      revalidatePath("/users/user");
      redirect("/users/user");
    } catch (err) {
      console.error("Error updating student:", err);
      return { error: "Failed to update student" };
    }
  }

  return (
    <div className="mx-auto max-w-2xl p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Edit Student</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Update student information
        </p>
      </div>
      <StudentEditForm user={user} updateAction={updateStudent} />
    </div>
  );
}
