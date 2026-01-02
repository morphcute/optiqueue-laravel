// src/app/(admin)/departments/page.tsx
import DepartmentTable from "@/components/department/department-table";
import { fetchDepartments } from "@/lib/api";

export const revalidate = 0;

export default async function DepartmentsPage() {
  try {
    const departments = await fetchDepartments();
    const lastUpdated = new Date().toLocaleString();

    return (
      <div className="w-full">
        <div className="mx-auto w-full max-w-7xl space-y-4 px-2 sm:space-y-6 sm:px-4 lg:px-6">
          {/* Header */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-lg font-semibold sm:text-2xl">
                Departments
              </h1>
              <p className="text-xs text-muted-foreground sm:text-sm">
                Manage campus departments and their queue services.
              </p>
            </div>
            <p className="text-xs text-muted-foreground sm:text-sm">
              Last updated: {lastUpdated} ({departments.length}{" "}
              {departments.length === 1 ? "department" : "departments"})
            </p>
          </div>

          {/* Table card */}
          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            <div className="border-b border-border bg-muted/40 px-4 py-2.5 text-xs text-muted-foreground sm:px-6">
              <span className="font-medium">Department list</span>
            </div>
            <div className="overflow-x-auto">
              <DepartmentTable departments={departments} />
            </div>
          </div>

          {/* Empty state */}
          {departments.length === 0 && (
            <div className="py-10 text-center text-sm text-muted-foreground">
              <p className="mb-1 text-base font-medium">
                No departments found
              </p>
              <p>Add your first department to get started.</p>
            </div>
          )}
        </div>
      </div>
    );
  } catch (err) {
    console.error("❌ Error loading departments page:", err);
    return (
      <div className="w-full">
        <div className="mx-auto w-full max-w-7xl space-y-4 px-2 sm:space-6 sm:px-4 lg:px-6">
          <h1 className="text-lg font-semibold sm:text-2xl">
            Departments
          </h1>
          <div className="overflow-hidden rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive sm:px-6">
            <p className="font-medium">
              Failed to load departments. Please check the server logs.
            </p>
          </div>
        </div>
      </div>
    );
  }
}
