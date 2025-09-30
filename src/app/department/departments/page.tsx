import DepartmentTable from "../../../components/department/department-table";

async function getDepartments() {
  // Use relative path – works both in dev & Docker
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL ?? ""}/api/departments`, {
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error("Failed to fetch departments");
  }

  return res.json();
}

export default async function DepartmentsPage() {
  const data = await getDepartments();
  const departments = data.departments || [];
  const lastUpdated = new Date().toLocaleString();

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Departments</h1>
        <p className="text-sm text-muted-foreground">
          Last Updated: {lastUpdated}
        </p>
      </div>

      <DepartmentTable departments={departments} />
    </div>
  );
}
