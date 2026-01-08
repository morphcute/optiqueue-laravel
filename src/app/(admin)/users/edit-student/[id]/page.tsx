// src/app/(admin)/users/edit-student/[id]/page.tsx
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import StudentEditForm from "@/components/users/student-edit-form";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default async function EditStudentPage(props: any) {
  const idParam = props?.params?.id as string | undefined;

  if (!idParam) {
    notFound();
  }

  const userId = parseInt(idParam, 10);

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

  return (
    <div className="mx-auto max-w-2xl p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Edit Student</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Update student information
        </p>
      </div>
      <StudentEditForm user={user} />
    </div>
  );
}
