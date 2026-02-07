// src/components/users/student-table.tsx
"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface StudentRow {
  UserID: number;
  Name: string;
  Username: string;
  Email: string;
  Role: string;
  status: "Active" | "Inactive" | string;
  student_id?: string | null;
}

const PAGE_SIZE = 10;

export default function StudentTable({ users }: { users: StudentRow[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) =>
      [u.Name, u.Username, u.Email, u.student_id].some((field) =>
        field?.toLowerCase().includes(q),
      ),
    );
  }, [users, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

  const paged = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  if (page > totalPages) {
    setPage(1);
  }

  if (!users || users.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-muted-foreground">
        <p className="text-base font-medium">No students available</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {/* Search bar */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <Input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
          placeholder="Search by name, username, email, or student ID..."
          className="h-9 max-w-full sm:max-w-xs text-sm"
        />
        <p className="text-xs text-muted-foreground text-right">
          Showing {filtered.length} of {users.length}
        </p>
      </div>

      <div className="w-full overflow-x-auto border rounded-lg">
        <table className="w-full text-sm min-w-[640px]">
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
                Student ID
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
            {paged.map((user) => (
              <tr
                key={user.UserID}
                className="border-b border-border bg-card transition-colors hover:bg-muted/60"
              >
                <td className="px-4 py-2.5 font-medium text-foreground sm:px-6 break-words max-w-[160px]">
                  {user.Name}
                </td>
                <td className="px-4 py-2.5 text-xs text-muted-foreground sm:px-6 sm:text-sm break-all max-w-[150px]">
                  {user.Username}
                </td>
                <td className="px-4 py-2.5 text-xs text-muted-foreground sm:px-6 sm:text-sm break-all max-w-[220px]">
                  {user.Email}
                </td>
                <td className="px-4 py-2.5 sm:px-6">
                  {user.student_id ? (
                    <span className="inline-flex rounded-full bg-blue-500/10 px-2.5 py-0.5 text-[11px] font-mono font-medium text-blue-400">
                      {user.student_id}
                    </span>
                  ) : (
                    <span className="text-muted-foreground text-xs">—</span>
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
                    onClick={() =>
                      router.push(`/users/edit-student/${user.UserID}`)
                    }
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
                  colSpan={6}
                  className="px-4 py-6 text-center text-xs text-muted-foreground sm:px-6"
                >
                  No students match &quot;{query}&quot;.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Pagination footer */}
        {filtered.length > 0 && (
          <div className="flex flex-col gap-2 items-start justify-between bg-muted px-4 py-2 text-xs text-muted-foreground sm:flex-row sm:items-center">
            <span>
              Page {page} of {totalPages} • Showing {paged.length} of{" "}
              {filtered.length} filtered students
            </span>
            <div className="flex items-center gap-1 self-end sm:self-auto">
              <Button
                variant="outline"
                size="icon"
                className="h-7 w-7"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="h-7 w-7"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
