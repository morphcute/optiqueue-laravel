"use client";

import React from "react";
import Link from "next/link";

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
  if (!departments || departments.length === 0) {
    return (
      <div className="py-10 text-center text-sm text-muted-foreground">
        <p className="text-base font-medium">No departments available</p>
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/60">
            <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground sm:px-6">
              Department
            </th>
            <th className="px-4 py-2.5 text-left text-xs font-semibold text-muted-foreground sm:px-6">
              Created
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
          {departments.map((d) => (
            <tr
              key={d.departmentId}
              className="border-b border-border bg-card hover:bg-muted/60 transition-colors"
            >
              <td className="px-4 py-2.5 font-medium text-foreground sm:px-6">
                {d.name}
              </td>

              <td className="px-4 py-2.5 text-muted-foreground sm:px-6">
                {new Date(d.datecreated).toLocaleDateString()}
              </td>

              <td className="px-4 py-2.5 sm:px-6">
                <span
                  className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    d.status === "Active"
                      ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/40"
                      : "bg-destructive/10 text-destructive border border-destructive/40"
                  }`}
                >
                  {d.status}
                </span>
              </td>

              <td className="px-4 py-2.5 sm:px-6">
                <Link
                  href={`/department/departments/${d.departmentId}`}
                  className="inline-flex items-center rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
                >
                  Edit
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
