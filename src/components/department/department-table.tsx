"use client";

import React from "react";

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
  if (departments?.length === 0) {
    return (
      <div className="text-center py-12 text-gray-400">
        <p className="text-lg">No departments available</p>
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-gray-700 bg-gray-900">
            <th className="px-6 py-4 text-left text-sm font-semibold">Name</th>
            <th className="px-6 py-4 text-left text-sm font-semibold">Created</th>
            <th className="px-6 py-4 text-left text-sm font-semibold">Status</th>
            <th className="px-6 py-4 text-left text-sm font-semibold">Actions</th>
          </tr>
        </thead>
        <tbody>
          {departments.map((d) => (
            <tr
              key={d.departmentId}
              className="border-b border-gray-700 hover:bg-gray-800/50 transition-colors"
            >
              <td className="px-6 py-4 font-medium">{d.name}</td>

              <td className="px-6 py-4 text-sm text-gray-400">
                {new Date(d.datecreated).toLocaleDateString()}
              </td>

              <td className="px-6 py-4">
                <span
                  className={`px-3 py-1 rounded text-sm font-medium ${
                    d.status === "Active"
                      ? "bg-green-600/20 text-green-400 border border-green-600/50"
                      : "bg-red-600/20 text-red-400 border border-red-600/50"
                  }`}
                >
                  {d.status}
                </span>
              </td>

              <td className="px-6 py-4">
                <a
                  href={`/department/departments/${d.departmentId}`}
                  className="px-4 py-2 bg-yellow-500 hover:bg-yellow-600 text-black rounded font-medium transition-colors inline-block"
                >
                  Edit
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}