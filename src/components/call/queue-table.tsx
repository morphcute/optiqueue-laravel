// src/components/call/queue-table.tsx
"use client";

import React from "react";
import TableWrapper from "../ui/table-wrapper";

export type Queue = {
  QueueID: number;
  TicketNumber: string | null;
  ServiceName: string | null;
  Status: string;
  CreatedDateTime: string | null;
  CalledDateTime?: string | null;
};

export default function QueueTable({ queues }: { queues: Queue[] }) {
  return (
    <TableWrapper
      headers={[
        "Queue ID",
        "Ticket",
        "Service",
        "Status",
        "Queued Date",
        "Called Date",
      ]}
      colSpan={6}
      emptyMessage="No records found for today"
    >
      {queues.map((q, idx) => {
        const key = `${q.QueueID}-${q.Status}-${q.CreatedDateTime ?? ""}-${q.CalledDateTime ?? ""}-${idx}`;
        return (
          <tr
            key={key}
            className="hover:bg-gray-700 transition-colors"
          >
            <td className="px-6 py-4 font-semibold">{q.QueueID}</td>
            <td className="px-6 py-4">{q.TicketNumber ?? "N/A"}</td>
            <td className="px-6 py-4">{q.ServiceName ?? "N/A"}</td>
            <td className="px-6 py-4">
              <span
                className={`px-3 py-1 rounded-full text-xs font-medium ${
                  q.Status === "Called"
                    ? "bg-green-600 text-white"
                    : q.Status === "Waiting"
                    ? "bg-yellow-500 text-black"
                    : "bg-red-600 text-white"
                }`}
              >
                {q.Status}
              </span>
            </td>
            <td className="px-6 py-4">
              {q.CreatedDateTime
                ? new Date(q.CreatedDateTime).toLocaleString()
                : "N/A"}
            </td>
            <td className="px-6 py-4">
              {q.CalledDateTime
                ? new Date(q.CalledDateTime).toLocaleString()
                : "—"}
            </td>
          </tr>
        );
      })}
    </TableWrapper>
  );
}
