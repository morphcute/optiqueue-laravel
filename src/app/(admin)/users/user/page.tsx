import UserTable from "@/components/users/user-table";

async function getUsers() {
  const res = await fetch(
    `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/users`,
    {
      cache: "no-store",
    }
  );
  if (!res.ok) throw new Error("Failed to fetch users");
  return res.json();
}

export default async function UserListPage() {
  const data = await getUsers();
  const users = data.users || [];
  const lastUpdated = new Date().toLocaleString();

  return (
    <div className="w-full">
      <div className="mx-auto w-full max-w-7xl px-2 sm:px-4 lg:px-6 space-y-4 sm:space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-xl sm:text-2xl font-bold">Users</h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Last Updated: {lastUpdated}
          </p>
        </div>

        {/* Table */}
        <div className="rounded-xl border border-border bg-card shadow-sm">
          <div className="overflow-x-auto">
            <UserTable users={users} />
          </div>
        </div>
      </div>
    </div>
  );
}
