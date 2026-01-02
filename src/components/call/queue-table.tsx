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
  if (!queues || queues.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p className="text-lg">No records found for today</p>
      </div>
    );
  }

  const getStatusStyles = (status: string) => {
    switch (status) {
      case "Called":
        return "bg-emerald-500/10 text-emerald-500 border border-emerald-500/40";
      case "Waiting":
        return "bg-amber-500/10 text-amber-500 border border-amber-500/40";
      default:
        return "bg-red-500/10 text-red-500 border border-red-500/40";
    }
  };

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/60">
            <th className="px-4 sm:px-6 py-3 text-left font-semibold text-muted-foreground">
              Queue ID
            </th>
            <th className="px-4 sm:px-6 py-3 text-left font-semibold text-muted-foreground">
              Ticket
            </th>
            <th className="px-4 sm:px-6 py-3 text-left font-semibold text-muted-foreground">
              Service
            </th>
            <th className="px-4 sm:px-6 py-3 text-left font-semibold text-muted-foreground">
              Status
            </th>
            <th className="px-4 sm:px-6 py-3 text-left font-semibold text-muted-foreground">
              Queued
            </th>
            <th className="px-4 sm:px-6 py-3 text-left font-semibold text-muted-foreground">
              Called
            </th>
          </tr>
        </thead>
        <tbody>
          {queues.map((q, idx) => {
            const key = `${q.QueueID}-${q.Status}-${q.CreatedDateTime ?? ""}-${q.CalledDateTime ?? ""}-${idx}`;

            return (
              <tr
                key={key}
                className="border-b border-border/60 hover:bg-accent/40 transition-colors"
              >
                <td className="px-4 sm:px-6 py-3 font-semibold text-primary">
                  {q.QueueID}
                </td>

                <td className="px-4 sm:px-6 py-3">
                  {q.TicketNumber ? (
                    <code className="px-2 py-1 rounded bg-muted text-foreground text-xs sm:text-sm font-mono">
                      {q.TicketNumber}
                    </code>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </td>

                <td className="px-4 sm:px-6 py-3">
                  {q.ServiceName ? (
                    <span className="inline-flex items-center px-2 py-1 rounded bg-primary/10 text-primary text-xs sm:text-sm">
                      {q.ServiceName}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </td>

                <td className="px-4 sm:px-6 py-3">
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-full text-xs sm:text-sm font-medium ${getStatusStyles(
                      q.Status,
                    )}`}
                  >
                    {q.Status}
                  </span>
                </td>

                <td className="px-4 sm:px-6 py-3 text-xs sm:text-sm text-foreground">
                  {q.CreatedDateTime
                    ? new Date(q.CreatedDateTime).toLocaleString()
                    : "—"}
                </td>

                <td className="px-4 sm:px-6 py-3 text-xs sm:text-sm text-muted-foreground">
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
