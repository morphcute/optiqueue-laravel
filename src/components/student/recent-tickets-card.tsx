// src/components/student/recent-tickets-card.tsx
"use client";

import { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { StudentTicketDialog } from "@/components/student/student-ticket-dialog";
import { Clock, Users, Ticket, ChevronRight } from "lucide-react";

interface RecentTicket {
  id: number;
  ticketNumber: string;
  serviceName: string;
  departmentName: string;
  createdAt: string;
  position?: number;
  waiting?: number;
  status?: "waiting" | "called" | "serving" | "completed" | "no_show" | "canceled";
}

interface Props {
  tickets: RecentTicket[];
}

export function RecentTicketsCard({ tickets }: Props) {
  const [selectedTicketId, setSelectedTicketId] = useState<number | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [enhancedTickets, setEnhancedTickets] = useState<RecentTicket[]>(tickets);

  // Poll for real-time status updates for active tickets
  useEffect(() => {
    const activeTicketIds = tickets
      .filter(t => t.status === "waiting" || t.status === "called" || t.status === "serving")
      .map(t => t.id);

    if (activeTicketIds.length === 0) {
      setEnhancedTickets(tickets);
      return;
    }

    const pollStatuses = async () => {
      try {
        const updates = await Promise.all(
          activeTicketIds.map(async (ticketId) => {
            const res = await fetch(
              `/api/student/ticket-status?ticketId=${ticketId}`,
              { cache: "no-store" }
            );
            const data = await res.json();
            if (data.status === "success") {
              return {
                id: ticketId,
                waiting: data.waitingAhead,
                position: data.position,
                ticketStatus: data.ticketStatus, // Use the synced status from API
              };
            }
            return null;
          })
        );

        setEnhancedTickets((prev) =>
          prev.map((ticket) => {
            const update = updates.find((u) => u?.id === ticket.id);
            if (!update) return ticket;

            // Use the status from the API which syncs with Queue.Called
            return {
              ...ticket,
              waiting: update.waiting,
              position: update.position,
              status: update.ticketStatus || ticket.status,
            };
          })
        );
      } catch (error) {
        console.error("Failed to poll ticket statuses", error);
      }
    };

    // Initial poll
    pollStatuses();

    // Poll every 5 seconds
    const interval = setInterval(pollStatuses, 5000);

    return () => clearInterval(interval);
  }, [tickets]);

  const openTicket = (id: number) => {
    setSelectedTicketId(id);
    setDialogOpen(true);
  };

  const getStatusConfig = (status?: string) => {
    switch (status) {
      case "called":
        return {
          label: "Called",
          color: "bg-amber-500/20 text-amber-400 border-amber-500/30",
          glow: "shadow-amber-500/20",
          pulse: true,
        };
      case "serving":
        return {
          label: "Serving",
          color: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
          glow: "shadow-emerald-500/20",
          pulse: true,
        };
      case "completed":
        return {
          label: "Completed",
          color: "bg-slate-500/20 text-slate-400 border-slate-500/30",
          glow: "",
          pulse: false,
        };
      case "no_show":
        return {
          label: "No Show",
          color: "bg-red-500/20 text-red-400 border-red-500/30",
          glow: "",
          pulse: false,
        };
      case "canceled":
        return {
          label: "Canceled",
          color: "bg-slate-500/20 text-slate-400 border-slate-500/30",
          glow: "",
          pulse: false,
        };
      default:
        return {
          label: "Waiting",
          color: "bg-blue-500/20 text-blue-400 border-blue-500/30",
          glow: "shadow-blue-500/20",
          pulse: false,
        };
    }
  };

  if (enhancedTickets.length === 0) {
    return (
      <Card className="border-slate-700/40 bg-slate-800/30">
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-semibold text-slate-50 flex items-center gap-2">
            <Ticket className="h-4 w-4 text-blue-400" />
            Recent Tickets
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="mb-3 rounded-full bg-slate-800/60 p-4">
              <Ticket className="h-8 w-8 text-slate-600" />
            </div>
            <p className="text-sm font-medium text-slate-400">No recent tickets</p>
            <p className="mt-1 text-xs text-slate-500">
              Your queue tickets will appear here
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="border-slate-700/40 bg-slate-800/30">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-semibold text-slate-50 flex items-center gap-2">
              <Ticket className="h-4 w-4 text-blue-400" />
              Recent Tickets
            </CardTitle>
            <span className="text-xs text-slate-500">
              {enhancedTickets.length} {enhancedTickets.length === 1 ? "ticket" : "tickets"}
            </span>
          </div>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {enhancedTickets.map((ticket) => {
            const statusConfig = getStatusConfig(ticket.status);
            const isActive = ticket.status === "waiting" || ticket.status === "called" || ticket.status === "serving";

            return (
              <button
                key={ticket.id}
                onClick={() => openTicket(ticket.id)}
                className={`group relative w-full overflow-hidden rounded-xl border bg-gradient-to-br transition-all duration-300 hover:-translate-y-0.5 ${
                  isActive
                    ? "border-slate-700/60 from-slate-800/80 to-slate-800/60 hover:border-blue-500/50 hover:shadow-lg " + statusConfig.glow
                    : "border-slate-700/40 from-slate-800/60 to-slate-800/40 hover:border-slate-600/50"
                }`}
                type="button"
              >
                {/* Animated gradient overlay for active tickets */}
                {isActive && (
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-blue-500/5 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
                )}

                <div className="relative p-4">
                  {/* Header: Ticket Number & Status */}
                  <div className="mb-3 flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono text-2xl font-black tracking-wide text-blue-400 group-hover:text-blue-300 transition-colors">
                          {ticket.ticketNumber}
                        </span>
                        {statusConfig.pulse && (
                          <div className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                          </div>
                        )}
                      </div>
                      <p className="text-xs font-medium text-slate-400">
                        {ticket.serviceName}
                      </p>
                    </div>

                    <span
                      className={`rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${statusConfig.color}`}
                    >
                      {statusConfig.label}
                    </span>
                  </div>

                  {/* Queue Stats */}
                  {isActive && (ticket.position !== undefined || ticket.waiting !== undefined) && (
                    <div className="mb-3 grid grid-cols-2 gap-2">
                      {ticket.position !== undefined && (
                        <div className="rounded-lg border border-slate-700/50 bg-slate-900/50 px-3 py-2">
                          <p className="text-[10px] text-slate-500 mb-0.5">Position</p>
                          <p className="text-base font-bold text-slate-200">
                            #{ticket.position}
                          </p>
                        </div>
                      )}
                      {ticket.waiting !== undefined && (
                        <div className="rounded-lg border border-slate-700/50 bg-slate-900/50 px-3 py-2">
                          <p className="text-[10px] text-slate-500 mb-0.5 flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            Ahead
                          </p>
                          <p className={`text-base font-bold ${
                            ticket.waiting === 0 ? "text-amber-400" : "text-slate-200"
                          }`}>
                            {ticket.waiting}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Footer: Department & Time */}
                  <div className="flex items-center justify-between border-t border-slate-700/30 pt-2.5 mt-2.5">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-slate-500 mb-0.5">Department</p>
                      <p className="text-xs font-medium text-slate-300 truncate">
                        {ticket.departmentName}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 ml-2">
                      <div className="text-right">
                        <p className="text-[10px] text-slate-500 flex items-center justify-end gap-1">
                          <Clock className="h-3 w-3" />
                          {new Date(ticket.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 text-slate-600 group-hover:text-blue-400 transition-colors" />
                    </div>
                  </div>
                </div>

                {/* Active indicator line */}
                {isActive && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-blue-500 to-transparent" />
                )}
              </button>
            );
          })}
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