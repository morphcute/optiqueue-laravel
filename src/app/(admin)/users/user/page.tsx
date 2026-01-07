// src/app/users/page.tsx
import UserTable from "@/components/users/user-table";
import StudentTable from "@/components/users/student-table";
import PendingUserTable from "@/components/users/pending-user-table";
import { fetchUsers } from "@/lib/api";
import { prisma } from "@/lib/prisma";

export const revalidate = 0;

export default async function UserListPage() {
  try {
    // Fetch approved users
    const users = await fetchUsers();
    
    // Fetch pending users with all fields
    const pendingUsers = await prisma.pendingUser.findMany({
      where: { status: "pending" },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        username: true,
        birthday: true,
        aid: true,
        createdAt: true,
        status: true,
      },
    });

    const lastUpdated = new Date().toLocaleString();

    const staff = users.filter(
      (u: any) => u.Role === "Administrator" || u.Role === "Staff",
    );
    const students = users.filter((u: any) => u.Role === "Student");

    return (
      <div className="w-full">
        <div className="mx-auto w-full max-w-7xl space-y-4 px-2 sm:space-y-6 sm:px-4 lg:px-6">
          {/* Header */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-lg font-semibold sm:text-2xl">Users</h1>
              <p className="text-xs text-muted-foreground sm:text-sm">
                Manage student and staff accounts.
              </p>
            </div>
            <p className="text-xs text-muted-foreground sm:text-sm">
              Last updated: {lastUpdated} ({users.length}{" "}
              {users.length === 1 ? "user" : "users"})
            </p>
          </div>

          {/* Pending Approval Section */}
          {pendingUsers.length > 0 && (
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-muted-foreground">
                  Pending Approval
                </h2>
                <span className="rounded-full bg-yellow-100 px-2.5 py-0.5 text-xs font-medium text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400">
                  {pendingUsers.length}{" "}
                  {pendingUsers.length === 1 ? "pending" : "pending"}
                </span>
              </div>
              <div className="overflow-hidden rounded-xl border border-yellow-200 dark:border-yellow-800 bg-card shadow-sm">
                <div className="border-b border-yellow-200 dark:border-yellow-800 bg-yellow-50/50 dark:bg-yellow-900/10 px-4 py-2.5 text-xs text-yellow-800 dark:text-yellow-400 sm:px-6">
                  <span className="font-medium">
                    Students awaiting approval
                  </span>
                </div>
                <div className="overflow-x-auto p-3 sm:p-4">
                  <PendingUserTable users={pendingUsers} />
                </div>
              </div>
            </section>
          )}

          {/* Staff list */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-muted-foreground">
                Staff list (Administrators & Staff)
              </h2>
              <span className="text-xs text-muted-foreground">
                {staff.length} {staff.length === 1 ? "user" : "users"}
              </span>
            </div>
            <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
              <div className="border-b border-border bg-muted/40 px-4 py-2.5 text-xs text-muted-foreground sm:px-6">
                <span className="font-medium">Staff</span>
              </div>
              <div className="overflow-x-auto p-3 sm:p-4">
                <UserTable users={staff} />
              </div>
            </div>
            {staff.length === 0 && (
              <p className="text-xs text-muted-foreground">
                No staff accounts found.
              </p>
            )}
          </section>

          {/* Student list */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-muted-foreground">
                Student list
              </h2>
              <span className="text-xs text-muted-foreground">
                {students.length}{" "}
                {students.length === 1 ? "student" : "students"}
              </span>
            </div>
            <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
              <div className="border-b border-border bg-muted/40 px-4 py-2.5 text-xs text-muted-foreground sm:px-6">
                <span className="font-medium">Students</span>
              </div>
              <div className="overflow-x-auto p-3 sm:p-4">
                <StudentTable users={students} />
              </div>
            </div>
            {students.length === 0 && (
              <p className="text-xs text-muted-foreground">
                No student accounts found.
              </p>
            )}
          </section>
        </div>
      </div>
    );
  } catch (err) {
    console.error("❌ Error loading users page:", err);
    return (
      <div className="w-full">
        <div className="mx-auto w-full max-w-7xl space-y-4 px-2 sm:px-4 lg:px-6">
          <h1 className="text-lg font-semibold sm:text-2xl">Users</h1>
          <div className="overflow-hidden rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive sm:px-6">
            <p className="font-medium">
              Failed to load users. Please check the server logs.
            </p>
          </div>
        </div>
      </div>
    );
  }
}
