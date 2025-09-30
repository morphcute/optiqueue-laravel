"use client";

import React from "react";
import TableWrapper from "../ui/table-wrapper";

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
  return (
    <TableWrapper
      headers={["ID", "Name", "Date Created", "Status", "Actions"]}
      colSpan={5}
      emptyMessage="No departments found"
    >
      {departments.map((d) => (
        <tr
          key={d.departmentId}
          className="hover:bg-gray-700 transition-colors"
        >
          <td className="px-6 py-4 font-semibold">{d.departmentId}</td>
          <td className="px-6 py-4">{d.name}</td>
          <td className="px-6 py-4">
            {new Date(d.datecreated).toLocaleString()}
          </td>
          <td className="px-6 py-4">
            <span
              className={`px-3 py-1 rounded-full text-xs font-medium ${
                d.status === "Active"
                  ? "bg-green-600 text-white"
                  : "bg-red-600 text-white"
              }`}
            >
              {d.status}
            </span>
          </td>
          <td className="px-6 py-4">
            <a
              href={`/department/departments/${d.departmentId}`}
              className="px-3 py-1 bg-yellow-500 text-white rounded hover:bg-yellow-600"
            >
              Edit
            </a>
          </td>
        </tr>
      ))}
    </TableWrapper>
  );
}
