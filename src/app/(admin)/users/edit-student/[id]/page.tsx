import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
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
