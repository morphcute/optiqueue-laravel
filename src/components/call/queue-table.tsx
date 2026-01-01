"use client";

import React from "react";

export type Queue = {
  QueueID: number;
  TicketNumber: string | null;
  ServiceName: string | null;
  Status: string;
  CreatedDateTime: string | null;
  CalledDateTime?: string | null;
};

export default function QueueTable({ queues }: { queues: Queue[] }) {
  if (queues?.length === 0) {
    return (
      <div className="text-center py-12 text-gray-400">
        <p className="text-lg">No records found for today</p>
      </div>
    );
  }

  const getStatusStyles = (status: string) => {
    switch (status) {
      case "Called":
        return "bg-green-600/20 text-green-400 border border-green-600/50";
      case "Waiting":
        return "bg-yellow-600/20 text-yellow-400 border border-yellow-600/50";
      default:
        return "bg-red-600/20 text-red-400 border border-red-600/50";
    }
  };

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-gray-700 bg-gray-900">
            <th className="px-6 py-4 text-left text-sm font-semibold">Queue ID</th>
            <th className="px-6 py-4 text-left text-sm font-semibold">Ticket</th>
            <th className="px-6 py-4 text-left text-sm font-semibold">Service</th>
            <th className="px-6 py-4 text-left text-sm font-semibold">Status</th>
            <th className="px-6 py-4 text-left text-sm font-semibold">Queued</th>
            <th className="px-6 py-4 text-left text-sm font-semibold">Called</th>
          </tr>
        </thead>
        <tbody>
          {queues.map((q, idx) => {
            const key = `${q.QueueID}-${q.Status}-${q.CreatedDateTime ?? ""}-${q.CalledDateTime ?? ""}-${idx}`;
            return (
              <tr
                key={key}
                className="border-b border-gray-700 hover:bg-gray-800/50 transition-colors"
              >
                <td className="px-6 py-4 font-semibold text-blue-400">{q.QueueID}</td>

                <td className="px-6 py-4 font-medium">
                  {q.TicketNumber ? (
                    <code className="px-2 py-1 bg-gray-800 text-gray-300 rounded text-sm font-mono">
                      {q.TicketNumber}
                    </code>
                  ) : (
                    <span className="text-gray-500">—</span>
                  )}
                </td>

                <td className="px-6 py-4">
                  {q.ServiceName ? (
                    <span className="px-2 py-1 bg-blue-900/50 text-blue-200 rounded text-xs">
                      {q.ServiceName}
                    </span>
                  ) : (
                    <span className="text-gray-500">—</span>
                  )}
                </td>

                <td className="px-6 py-4">
                  <span
                    className={`px-3 py-1 rounded text-sm font-medium ${getStatusStyles(
                      q.Status
                    )}`}
                  >
                    {q.Status}
                  </span>
                </td>

                <td className="px-6 py-4 text-sm text-gray-300">
                  {q.CreatedDateTime
                    ? new Date(q.CreatedDateTime).toLocaleString()
                    : "—"}
                </td>

                <td className="px-6 py-4 text-sm text-gray-400">
                  {q.CalledDateTime
                    ? new Date(q.CalledDateTime).toLocaleString()
                    : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}