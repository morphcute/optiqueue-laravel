// src/components/student/recent-tickets-card.tsx
"use client";

import { useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { StudentTicketDialog } from "@/components/student/student-ticket-dialog";

interface RecentTicket {
  id: number;
  ticketNumber: string;
  serviceName: string;
  departmentName: string;
  createdAt: string;
}

interface Props {
  tickets: RecentTicket[];
}

export function RecentTicketsCard({ tickets }: Props) {
  const [selectedTicketId, setSelectedTicketId] = useState<number | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const openTicket = (id: number) => {
    setSelectedTicketId(id);
    setDialogOpen(true);
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Recent Tickets</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {tickets.map((ticket) => (
            <button
              key={ticket.id}
              onClick={() => openTicket(ticket.id)}
              className="w-full rounded-lg border bg-gray-50 px-3 py-3 text-left text-sm transition hover:-translate-y-[1px] hover:border-blue-500/60 hover:bg-blue-50/60 dark:bg-gray-800 dark:hover:bg-gray-800/80"
              type="button"
            >
              <div className="mb-1 flex items-center justify-between">
                <span className="font-mono text-lg font-bold text-blue-600 dark:text-blue-400">
                  {ticket.ticketNumber}
                </span>
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] uppercase tracking-[0.16em] text-gray-700 dark:bg-gray-700 dark:text-gray-300">
                  waiting
                </span>
              </div>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                {ticket.serviceName} · {ticket.departmentName}
              </p>
              <p className="text-[11px] text-gray-500 dark:text-gray-500">
                {new Date(ticket.createdAt).toLocaleString()}
              </p>
            </button>
          ))}
        </CardContent>
      </Card>

      <StudentTicketDialog
        ticketId={selectedTicketId}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
      />
    </>
  );
}
