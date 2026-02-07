// src/components/users/user-table.tsx
"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";

interface UserRow {
  UserID: number;
  Name: string;
  Username: string;
  Email: string;
  Role: string;
  AssignedCounterName?: string | null;
  status: "Active" | "Inactive" | string;
}

export default function UserTable({ users }: { users: UserRow[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) =>
      [u.Name, u.Username, u.Email].some((field) => field?.toLowerCase().includes(q)),
    );
  }, [users, query]);

  if (!users || users.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-muted-foreground">
        <p className="text-base font-medium">No users available</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {/* Search bar */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, username or email..."
          className="h-9 max-w-full sm:max-w-xs text-sm"
        />
        <p className="text-xs text-muted-foreground text-right">
          Showing {filtered.length} of {users.length}
        </p>
      </div>

      <div className="w-full overflow-x-auto border rounded-lg">
        <table className="w-full text-sm min-w-[720px]">
          <thead>
            <tr className="border-b border-border bg-muted/60">
              <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground sm:px-6">
                Name
              </th>
              <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground sm:px-6">
                Username
              </th>
              <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground sm:px-6">
                Email
              </th>
              <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground sm:px-6">
                Role
              </th>
              <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground sm:px-6">
                Assigned counter
              </th>
              <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground sm:px-6">
                Status
              </th>
              <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground sm:px-6">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((user) => (
              <tr
                key={user.UserID}
                className="border-b border-border bg-card transition-colors hover:bg-muted/60"
              >
                <td className="px-4 py-2.5 font-medium text-foreground sm:px-6 break-words max-w-[180px]">
                  {user.Name}
                </td>
                <td className="px-4 py-2.5 text-xs text-muted-foreground sm:px-6 sm:text-sm break-all max-w-[150px]">
                  {user.Username}
                </td>
                <td className="px-4 py-2.5 text-xs text-muted-foreground sm:px-6 sm:text-sm break-all max-w-[220px]">
                  {user.Email}
                </td>
                <td className="px-4 py-2.5 sm:px-6">
                  <span className="inline-flex rounded-full bg-purple-500/10 px-2.5 py-0.5 text-[11px] font-medium text-purple-400">
                    {user.Role}
                  </span>
                </td>
                <td className="px-4 py-2.5 text-xs sm:px-6 sm:text-sm">
                  {user.AssignedCounterName ? (
                    <span className="inline-flex rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">
                      {user.AssignedCounterName}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </td>
                <td className="px-4 py-2.5 sm:px-6">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      user.status === "Active"
                        ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/40"
                        : "bg-destructive/10 text-destructive border border-destructive/40"
                    }`}
                  >
                    {user.status}
                  </span>
                </td>
                <td className="px-4 py-2.5 sm:px-6">
                  <button
                    type="button"
                    onClick={() => router.push(`/users/edit/${user.UserID}`)}
                    className="inline-flex items-center rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
                  >
                    Edit
                  </button>
                </td>
              </tr>
            ))}

            {filtered.length === 0 && (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-6 text-center text-xs text-muted-foreground sm:px-6"
                >
                  No users match &quot;{query}&quot;.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
