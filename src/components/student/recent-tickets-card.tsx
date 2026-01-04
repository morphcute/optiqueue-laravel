"use client";

import { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
          bgColor: "from-purple-500/20 to-purple-500/5",
          borderColor: "border-purple-500/30",
          textColor: "text-purple-600 dark:text-purple-400",
          badgeColor: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300",
          pulse: true,
        };
      case "serving":
        return {
          label: "Serving",
          bgColor: "from-emerald-500/20 to-emerald-500/5",
          borderColor: "border-emerald-500/30",
          textColor: "text-emerald-600 dark:text-emerald-400",
          badgeColor: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300",
          pulse: true,
        };
      case "completed":
        return {
          label: "Completed",
          bgColor: "from-slate-500/10 to-slate-500/5",
          borderColor: "border-slate-200 dark:border-slate-700",
          textColor: "text-slate-600 dark:text-slate-400",
          badgeColor: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
          pulse: false,
        };
      case "no_show":
        return {
          label: "No Show",
          bgColor: "from-red-500/10 to-red-500/5",
          borderColor: "border-red-200 dark:border-red-900/30",
          textColor: "text-red-600 dark:text-red-400",
          badgeColor: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
          pulse: false,
        };
      case "canceled":
        return {
          label: "Canceled",
          bgColor: "from-slate-500/10 to-slate-500/5",
          borderColor: "border-slate-200 dark:border-slate-700",
          textColor: "text-slate-600 dark:text-slate-400",
          badgeColor: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
          pulse: false,
        };
      default:
        return {
          label: "Waiting",
          bgColor: "from-blue-500/20 to-blue-500/5",
          borderColor: "border-blue-500/30",
          textColor: "text-blue-600 dark:text-blue-400",
          badgeColor: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
          pulse: false,
        };
    }
  };

  const displayTickets = showAll ? enhancedTickets : enhancedTickets.slice(0, 10);

  if (enhancedTickets.length === 0) {
    return (
      <Card className="overflow-hidden border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-slate-50 to-indigo-50 dark:border-slate-800 dark:from-slate-800/50 dark:to-indigo-950/30">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-900/30">
              <Ticket className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div>
              <CardTitle className="text-xl font-bold">Recent Tickets</CardTitle>
              <p className="text-sm text-slate-600 dark:text-slate-400">Your queue history</p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-12">
          <div className="flex flex-col items-center justify-center text-center">
            <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-3xl bg-slate-100 dark:bg-slate-800">
              <Ticket className="h-10 w-10 text-slate-400" />
            </div>
            <h3 className="mb-2 text-lg font-semibold text-slate-900 dark:text-slate-50">
              No Recent Tickets
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Your queue tickets will appear here once you join a queue
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="overflow-hidden border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-slate-50 to-indigo-50 dark:border-slate-800 dark:from-slate-800/50 dark:to-indigo-950/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-900/30">
                <Ticket className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
              </div>
              <div>
                <CardTitle className="text-xl font-bold">Recent Tickets</CardTitle>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {enhancedTickets.length} ticket{enhancedTickets.length !== 1 ? "s" : ""} in your history
                </p>
              </div>
            </div>
            {enhancedTickets.length > 10 && (
              <Button
                variant="ghost"
                onClick={() => setShowAll(!showAll)}
                className="gap-2 rounded-xl bg-indigo-100 px-5 py-5 font-semibold text-indigo-700 hover:bg-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-300 dark:hover:bg-indigo-900/50"
              >
                {showAll ? "Show Less" : "View All"}
                <ChevronRight className={`h-4 w-4 transition-transform ${showAll ? "rotate-90" : ""}`} />
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-6 lg:p-8">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {displayTickets.map((ticket) => {
              const statusConfig = getStatusConfig(ticket.status);
              const isActive = ["waiting", "called", "serving"].includes(ticket.status || "");

              return (
                <button
                  key={ticket.id}
                  onClick={() => openTicket(ticket.id)}
                  type="button"
                  className={`group relative overflow-hidden rounded-2xl border bg-gradient-to-br text-left transition-all hover:-translate-y-1 hover:shadow-xl ${statusConfig.borderColor} ${statusConfig.bgColor}`}
                >
                  {isActive && statusConfig.pulse && (
                    <div className="absolute right-3 top-3">
                      <span className="relative flex h-3 w-3">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-75" />
                        <span className="relative inline-flex h-3 w-3 rounded-full bg-current" />
                      </span>
                    </div>
                  )}

                  <div className="p-5">
                    <div className="mb-4 flex items-start justify-between">
                      <div className="flex-1">
                        <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Ticket
                        </p>
                        <p className={`font-mono text-2xl font-extrabold ${statusConfig.textColor}`}>
                          {ticket.ticketNumber}
                        </p>
                      </div>
                      <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${statusConfig.badgeColor}`}>
                        {statusConfig.label}
                      </span>
                    </div>

                    {isActive && (ticket.position !== undefined || ticket.waiting !== undefined) && (
                      <div className="mb-4 grid grid-cols-2 gap-2">
                        {ticket.position !== undefined && (
                          <div className="rounded-xl border border-slate-200 bg-white/50 p-3 dark:border-slate-700 dark:bg-slate-800/50">
                            <p className="mb-1 text-xs text-slate-600 dark:text-slate-400">Position</p>
                            <p className="text-lg font-bold text-slate-900 dark:text-slate-50">#{ticket.position}</p>
                          </div>
                        )}
                        {ticket.waiting !== undefined && (
                          <div className="rounded-xl border border-slate-200 bg-white/50 p-3 dark:border-slate-700 dark:bg-slate-800/50">
                            <p className="mb-1 flex items-center gap-1 text-xs text-slate-600 dark:text-slate-400">
                              <Users className="h-3 w-3" />
                              Ahead
                            </p>
                            <p className={`text-lg font-bold ${ticket.waiting === 0 ? "text-emerald-600 dark:text-emerald-400" : "text-slate-900 dark:text-slate-50"}`}>
                              {ticket.waiting}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-700">
                      <div className="flex items-center gap-2">
                        <svg
                          className="h-4 w-4 flex-shrink-0 text-slate-400"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                          />
                        </svg>
                        <p className="truncate text-sm font-medium text-slate-700 dark:text-slate-300">
                          {ticket.departmentName}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 flex-shrink-0 text-slate-400" />
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {new Date(ticket.createdAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                      <p className="truncate text-xs text-slate-600 dark:text-slate-400">
                        {ticket.serviceName}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3 dark:border-slate-700">
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                        Click to view details
                      </span>
                      <ChevronRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-1" />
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