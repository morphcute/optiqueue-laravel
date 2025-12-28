"use client";

import React, { useState } from "react";

export default function TableWrapper({
  headers,
  colSpan,
  emptyMessage,
  children,
  searchable = false,
  searchPlaceholder = "Search...",
  onSearch,
}: {
  headers: string[];
  colSpan: number;
  emptyMessage: string;
  children: React.ReactNode;
  searchable?: boolean;
  searchPlaceholder?: string;
  onSearch?: (query: string) => void;
}) {
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);
    onSearch?.(query);
  };

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      {searchable && (
        <div className="flex items-center gap-4">
          <input
            type="text"
            value={searchQuery}
            onChange={handleSearch}
            placeholder={searchPlaceholder}
            className="flex-1 px-4 py-2 rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-shadow"
          />
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto rounded-lg shadow-md border border-border bg-card">
        <table className="min-w-full table-auto text-sm text-left">
          {/* Header */}
          <thead className="bg-muted text-foreground text-base border-b border-border">
            <tr>
              {headers.map((h, idx) => (
                <th key={idx} className="px-6 py-4 font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>

          {/* Body */}
          <tbody className="divide-y divide-border bg-card text-card-foreground">
            {React.Children.count(children) > 0 ? (
              children
            ) : (
              <tr>
                <td
                  colSpan={colSpan}
                  className="px-6 py-8 text-center text-muted-foreground italic"
                >
                  {emptyMessage}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
