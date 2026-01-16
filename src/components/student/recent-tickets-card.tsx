// ===== PART 1: RecentTicketsCard Component =====
// src/components/student/recent-tickets-card.tsx
"use client";

import { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StudentTicketDialog } from "@/components/student/student-ticket-dialog";
import { Clock, Users, Ticket, ChevronRight, Building2 } from "lucide-react";

interface RecentTicket {
  id: number;
  ticketNumber: string;
  serviceName: string;
  departmentName: string;
  createdAt: string;
  position?: number;
  waiting?: number;
  status?:
    | "waiting"
    | "called"
    | "serving"
    | "completed"
    | "no_show"
    | "canceled";
}

interface Props {
  tickets: RecentTicket[];
}

export function RecentTicketsCard({ tickets }: Props) {
  const [selectedTicketId, setSelectedTicketId] = useState<number | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [enhancedTickets, setEnhancedTickets] = useState<RecentTicket[]>(tickets);
  const [showAll, setShowAll] = useState(false);

  // Poll for real-time status updates
  useEffect(() => {
    if (tickets.length === 0) {
      setEnhancedTickets([]);
      return;
    }

    const pollStatuses = async () => {
      try {
        const updates = await Promise.all(
          tickets.map(async (ticket) => {
            const res = await fetch(
              `/api/student/ticket-status?ticketId=${ticket.id}`,
              { cache: "no-store" },
            );
            const data = await res.json();
            if (data.status === "success") {
              return {
                id: ticket.id,
                waiting: data.waitingAhead,
                position: data.position,
                ticketStatus: data.ticketStatus,
              };
            }
            return null;
          }),
        );

        setEnhancedTickets((prev) =>
          prev.map((ticket) => {
            const update = updates.find((u) => u?.id === ticket.id);
            if (!update) return ticket;
            return {
              ...ticket,
              waiting: update.waiting,
              position: update.position,
              status: (update.ticketStatus || ticket.status) as RecentTicket["status"],
            };
          }),
        );
      } catch (error) {
        console.error("Failed to poll ticket statuses", error);
      }
    };

    pollStatuses();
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
          bgColor: "bg-purple-50 dark:bg-purple-950/20",
          borderColor: "border-purple-200 dark:border-purple-900/30",
          textColor: "text-purple-700 dark:text-purple-300",
          badgeColor: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
          dotColor: "bg-purple-500",
          pulse: true,
        };
      case "serving":
        return {
          label: "Serving",
          bgColor: "bg-emerald-50 dark:bg-emerald-950/20",
          borderColor: "border-emerald-200 dark:border-emerald-900/30",
          textColor: "text-emerald-700 dark:text-emerald-300",
          badgeColor: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
          dotColor: "bg-emerald-500",
          pulse: true,
        };
      case "completed":
        return {
          label: "Completed",
          bgColor: "bg-slate-50 dark:bg-slate-800/50",
          borderColor: "border-slate-200 dark:border-slate-700",
          textColor: "text-slate-700 dark:text-slate-300",
          badgeColor: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
          dotColor: "bg-slate-400",
          pulse: false,
        };
      case "no_show":
        return {
          label: "No Show",
          bgColor: "bg-red-50 dark:bg-red-950/20",
          borderColor: "border-red-200 dark:border-red-900/30",
          textColor: "text-red-700 dark:text-red-300",
          badgeColor: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
          dotColor: "bg-red-500",
          pulse: false,
        };
      case "canceled":
        return {
          label: "Canceled",
          bgColor: "bg-slate-50 dark:bg-slate-800/50",
          borderColor: "border-slate-200 dark:border-slate-700",
          textColor: "text-slate-700 dark:text-slate-300",
          badgeColor: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
          dotColor: "bg-slate-400",
          pulse: false,
        };
      default:
        return {
          label: "Waiting",
          bgColor: "bg-blue-50 dark:bg-blue-950/20",
          borderColor: "border-blue-200 dark:border-blue-900/30",
          textColor: "text-blue-700 dark:text-blue-300",
          badgeColor: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
          dotColor: "bg-blue-500",
          pulse: false,
        };
    }
  };

  const displayTickets = showAll ? enhancedTickets : enhancedTickets.slice(0, 8);

  if (enhancedTickets.length === 0) {
    return null;
  }

  return (
    <>
      <Card className="overflow-hidden border-slate-200 bg-white shadow-lg dark:border-slate-800 dark:bg-slate-900">
        <CardHeader className="border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-900/40">
                <Ticket className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              </div>
              <div>
                <CardTitle className="text-base font-bold">Recent Tickets</CardTitle>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {enhancedTickets.length} ticket{enhancedTickets.length !== 1 ? "s" : ""} in history
                </p>
              </div>
            </div>
            {enhancedTickets.length > 8 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowAll(!showAll)}
                className="gap-1 rounded-lg text-xs font-semibold"
              >
                {showAll ? "Show Less" : `View All (${enhancedTickets.length})`}
                <ChevronRight className={`h-3.5 w-3.5 transition-transform ${showAll ? "rotate-90" : ""}`} />
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {displayTickets.map((ticket) => {
              const statusConfig = getStatusConfig(ticket.status);
              const isActive = ["waiting", "called", "serving"].includes(ticket.status || "");

              return (
                <button
                  key={ticket.id}
                  onClick={() => openTicket(ticket.id)}
                  type="button"
                  className={`group relative overflow-hidden rounded-xl border text-left transition-all hover:-translate-y-0.5 hover:shadow-md ${statusConfig.borderColor} ${statusConfig.bgColor}`}
                >
                  {/* Pulse indicator for active tickets */}
                  {isActive && statusConfig.pulse && (
                    <div className="absolute right-3 top-3 z-10">
                      <span className="relative flex h-2.5 w-2.5">
                        <span className={`absolute inline-flex h-full w-full animate-ping rounded-full ${statusConfig.dotColor} opacity-75`} />
                        <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${statusConfig.dotColor}`} />
                      </span>
                    </div>
                  )}

                  <div className="p-4">
                    {/* Header: Ticket Number & Status */}
                    <div className="mb-3 flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="mb-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Ticket
                        </p>
                        <p className={`truncate font-mono text-xl font-black ${statusConfig.textColor}`}>
                          {ticket.ticketNumber}
                        </p>
                      </div>
                      <span className={`flex-shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${statusConfig.badgeColor}`}>
                        {statusConfig.label}
                      </span>
                    </div>

                    {/* Active Ticket Stats */}
                    {isActive && (ticket.position !== undefined || ticket.waiting !== undefined) && (
                      <div className="mb-3 grid grid-cols-2 gap-2">
                        {ticket.position !== undefined && (
                          <div className="rounded-lg border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-800">
                            <p className="mb-0.5 text-[10px] text-slate-600 dark:text-slate-400">Position</p>
                            <p className="text-base font-bold text-slate-900 dark:text-slate-50">#{ticket.position}</p>
                          </div>
                        )}
                        {ticket.waiting !== undefined && (
                          <div className="rounded-lg border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-800">
                            <p className="mb-0.5 flex items-center gap-1 text-[10px] text-slate-600 dark:text-slate-400">
                              <Users className="h-3 w-3" />
                              Ahead
                            </p>
                            <p className={`text-base font-bold ${ticket.waiting === 0 ? "text-emerald-600 dark:text-emerald-400" : "text-slate-900 dark:text-slate-50"}`}>
                              {ticket.waiting}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Ticket Details */}
                    <div className="space-y-2 border-t border-slate-200 pt-3 dark:border-slate-700">
                      <div className="flex items-center gap-2">
                        <Building2 className="h-3.5 w-3.5 flex-shrink-0 text-slate-400" />
                        <p className="truncate text-xs font-medium text-slate-700 dark:text-slate-300">
                          {ticket.departmentName}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-3.5 w-3.5 flex-shrink-0 text-slate-400" />
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {new Date(ticket.createdAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                      <p className="truncate text-[11px] text-slate-600 dark:text-slate-400">
                        {ticket.serviceName}
                      </p>
                    </div>

                    {/* View Details CTA */}
                    <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-2 dark:border-slate-700">
                      <span className="text-[10px] font-medium text-slate-600 dark:text-slate-400">
                        View details
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 text-slate-400 transition-transform group-hover:translate-x-0.5" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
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