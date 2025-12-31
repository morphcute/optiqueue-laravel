import UserTable from "@/components/users/user-table";
import { fetchUsers } from "@/lib/api"; // ✅ Use lib function

export const revalidate = 0; // ✅ Disable caching - always fetch fresh data

export default async function UserListPage() {
  try {
    // ✅ Fetch users from lib
    const users = await fetchUsers();
    const lastUpdated = new Date().toLocaleString();

    return (
      <div className="w-full">
        <div className="mx-auto w-full max-w-7xl px-2 sm:px-4 lg:px-6 space-y-4 sm:space-y-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h1 className="text-xl sm:text-2xl font-bold">Users</h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Last Updated: {lastUpdated} ({users.length} users)
            </p>
          </div>

          {/* Table */}
          <div className="rounded-xl border border-border bg-card shadow-sm">
            <div className="overflow-x-auto">
              <UserTable users={users} />
            </div>
          </div>

          {/* Empty state */}
          {users.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <p className="text-lg mb-2">No users found</p>
              <p className="text-sm">Add your first user to get started!</p>
            </div>
          )}
        </div>
      </div>
    );
  } catch (err) {
    console.error("❌ Error loading users page:", err);
    return (
      <div className="w-full">
        <div className="mx-auto w-full max-w-7xl px-2 sm:px-4 lg:px-6 space-y-4 sm:space-y-6">
          <h1 className="text-xl sm:text-2xl font-bold">Users</h1>
          <div className="rounded-xl border border-red-500 bg-red-50 p-4">
            <p className="text-red-800">Failed to load users. Please check the server logs.</p>
          </div>
        </div>
      </div>
    );
  }
}