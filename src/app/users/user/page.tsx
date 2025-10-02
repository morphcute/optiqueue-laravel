import UserTable from "@/components/users/user-table";

async function getUsers() {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/users`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Failed to fetch users");
  return res.json();
}

export default async function UserListPage() {
  const data = await getUsers();
  const users = data.users || [];
  const lastUpdated = new Date().toLocaleString();

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Users</h1>
        <p className="text-sm text-muted-foreground">
          Last Updated: {lastUpdated}
        </p>
      </div>
      <UserTable users={users} />
    </div>
  );
}
