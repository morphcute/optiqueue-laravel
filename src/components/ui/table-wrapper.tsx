"use client";

import React from "react";

export default function TableWrapper({
  headers,
  colSpan,
  emptyMessage,
  children,
}: {
  headers: string[];
  colSpan: number;
  emptyMessage: string;
  children: React.ReactNode;
}) {
  return (
    <div className="overflow-x-auto rounded-lg shadow-lg border border-gray-300 dark:border-gray-700">
      <table className="min-w-full table-auto text-sm text-left">
        {/* Header */}
        <thead className="bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-base">
          <tr>
            {headers.map((h, idx) => (
              <th key={idx} className="px-6 py-4">
                {h}
              </th>
            ))}
          </tr>
        </thead>

        {/* Body */}
        <tbody className="divide-y divide-gray-200 dark:divide-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-200">
          {React.Children.count(children) > 0 ? (
            children
          ) : (
            <tr>
              <td
                colSpan={colSpan}
                className="px-6 py-6 text-center text-gray-500 dark:text-gray-400 italic"
              >
                {emptyMessage}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
