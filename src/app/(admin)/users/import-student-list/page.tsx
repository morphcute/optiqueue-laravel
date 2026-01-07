// src/app/users/import-student-list/page.tsx
import ImportStudentListClient from "@/components/users/import-student-list-client";
import { prisma } from "@/lib/prisma";

export const metadata = {
  title: "Import Student List | OptiQueue",
};

export default async function ImportStudentListPage() {
  // Fetch existing students for display
  const students = await prisma.studentList.findMany({
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="w-full">
      <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Student List Management</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Import and manage the master student list for registration validation
            </p>
          </div>
          <div className="text-sm text-muted-foreground">
            {students.length} students in database
          </div>
        </div>

        <ImportStudentListClient students={students} />
      </div>
    </div>
  );
}
