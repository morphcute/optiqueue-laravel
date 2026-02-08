"use client";

import Link from "next/link";
import { Search, MoreVertical, Edit, Trash2 } from "lucide-react";
import { useMemo, useRef, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

type Department = {
  departmentId: number;
  name: string;
  datecreated: string;
  status: string;
};

export default function DepartmentTable({
  departments,
}: {
  departments: Department[];
}) {
  const router = useRouter();
  const searchRef = useRef<HTMLInputElement | null>(null);
  const [search, setSearch] = useState("");
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpenMenuId(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleDelete = async (id: number) => {
    if (confirm("Are you sure you want to delete this department?")) {
      try {
        const res = await fetch(`/api/departments/${id}`, { method: "DELETE" });
        if (res.ok) {
          toast.success("Department deleted");
          router.refresh();
        } else {
          toast.error("Failed to delete department");
        }
      } catch (err) {
        toast.error("Error deleting department");
      }
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return departments;
    return departments.filter((d) => d.name?.toLowerCase().includes(q));
  }, [departments, search]);

  if (!departments || departments.length === 0) {
    return (
      <div className="py-12 text-center text-muted-foreground">
        <p className="text-lg font-medium">No departments available</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            ref={searchRef}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search departments..."
            className="w-full h-10 rounded-xl border border-border bg-background pl-10 pr-16 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
          />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 hidden sm:flex pointer-events-none">
            <span className="inline-flex h-5 items-center justify-center rounded border border-border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
              Ctrl K
            </span>
          </div>
        </div>
        <div className="text-xs text-muted-foreground">
          Showing {filtered.length} of {departments.length}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm" ref={menuRef}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/60">
                <th className="px-4 sm:px-6 py-3 text-left font-semibold text-muted-foreground">Department</th>
                <th className="px-4 sm:px-6 py-3 text-left font-semibold text-muted-foreground">Created</th>
                <th className="px-4 sm:px-6 py-3 text-left font-semibold text-muted-foreground">Status</th>
                <th className="px-4 sm:px-6 py-3 text-left font-semibold text-muted-foreground">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((d) => (
                <tr
                  key={d.departmentId}
                  className="group border-b border-border/60 hover:bg-accent/40 transition-colors bg-card"
                >
                  <td className="px-4 sm:px-6 py-3 font-medium text-foreground">
                    {d.name}
                  </td>

                  <td className="px-4 sm:px-6 py-3 text-muted-foreground">
                    {new Date(d.datecreated).toLocaleDateString()}
                  </td>

                  <td className="px-4 sm:px-6 py-3">
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ring-1 ring-inset ${
                        d.status === "Active"
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20"
                          : "bg-amber-500/10 text-amber-600 dark:text-amber-400 ring-amber-500/20"
                      }`}
                    >
                      {d.status}
                    </span>
                  </td>

                  <td className="px-4 sm:px-6 py-3">
                    <div className="relative">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenMenuId(openMenuId === d.departmentId ? null : d.departmentId);
                        }}
                        className="inline-flex items-center justify-center rounded-lg border border-transparent p-1.5 text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-all"
                      >
                        <MoreVertical className="h-4 w-4" />
                      </button>

                      {openMenuId === d.departmentId && (
                        <div className="absolute right-0 top-full mt-1 w-48 rounded-lg border border-border bg-popover text-popover-foreground shadow-lg z-50 animate-in fade-in zoom-in-95 duration-200">
                          <div className="p-1">
                            <Link
                              href={`/department/departments/${d.departmentId}`}
                              className="w-full flex items-center gap-2 px-2 py-1.5 text-sm rounded-md hover:bg-accent hover:text-accent-foreground transition-colors text-left"
                            >
                              <Edit className="h-4 w-4" />
                              Edit Department
                            </Link>
                            <div className="h-px bg-border my-1" />
                            <button
                              onClick={() => handleDelete(d.departmentId)}
                              className="w-full flex items-center gap-2 px-2 py-1.5 text-sm rounded-md hover:bg-red-500/10 text-red-600 dark:text-red-400 transition-colors text-left"
                            >
                              <Trash2 className="h-4 w-4" />
                              Delete
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
