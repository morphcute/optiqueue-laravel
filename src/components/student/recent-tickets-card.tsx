"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StudentTicketDialog } from "@/components/student/student-ticket-dialog";
import { Clock, Users, Ticket, ChevronRight, Building2, RefreshCw, Zap, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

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
  const router = useRouter();
  const [selectedTicketId, setSelectedTicketId] = useState<number | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [enhancedTickets, setEnhancedTickets] = useState<RecentTicket[]>(tickets);
  const [showAll, setShowAll] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchRecentTickets = async () => {
    try {
      const res = await fetch("/api/student/recent-tickets");
      if (res.ok) {
        const data = await res.json();
        setEnhancedTickets(data);
      }
    } catch (error) {
      console.error("Failed to fetch recent tickets:", error);
    }
  };

  // Expose refresh function for VirtualQueue component
  useEffect(() => {
    (window as any).refreshRecentTickets = () => {
      setIsRefreshing(true);
      router.refresh();
      fetchRecentTickets();
      // Reset loading state after a delay (since we don't know exactly when refresh finishes)
      setTimeout(() => setIsRefreshing(false), 2000);
    };
    return () => {
      delete (window as any).refreshRecentTickets;
    };
  }, [router]);

  // Update local state when props change
  useEffect(() => {
    setEnhancedTickets(tickets);
    setIsRefreshing(false);
  }, [tickets]);

  // Poll for real-time status updates
  useEffect(() => {
    if (tickets.length === 0) {
      setEnhancedTickets([]);
      return;
    }

    const pollStatuses = async () => {
      try {
        // Poll active tickets AND recent tickets (to fix potential wrong 'completed' status)
        // We include top 5 recent tickets regardless of status, plus any other active ones
        const ticketsToPoll = new Set<RecentTicket>();
        
        // Add top 5 tickets
        tickets.slice(0, 5).forEach(t => ticketsToPoll.add(t));
        
        // Add all active tickets
        tickets.forEach(t => {
          if (["waiting", "called", "serving"].includes(t.status || "")) {
            ticketsToPoll.add(t);
          }
        });
        
        const uniqueTickets = Array.from(ticketsToPoll);

        if (uniqueTickets.length === 0) return;

        // Use bulk API
        const ticketIds = uniqueTickets.map((t) => t.id).join(",");
        const res = await fetch(
          `/api/student/ticket-status?ticketIds=${ticketIds}`,
          { cache: "no-store" },
        );
        const data = await res.json();

        if (data.status === "success" && Array.isArray(data.results)) {
          const updates = data.results;

          setEnhancedTickets((prev) =>
            prev.map((ticket) => {
              const update = updates.find((u: any) => u.ticketId === ticket.id);
              if (!update) return ticket;
              return {
                ...ticket,
                waiting: update.waiting,
                position: update.position,
                status: (update.ticketStatus ||
                  ticket.status) as RecentTicket["status"],
              };
            }),
          );
        }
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
          gradient: "from-purple-500 to-indigo-600",
          bgColor: "bg-purple-50 dark:bg-purple-900/10",
          borderColor: "border-purple-200 dark:border-purple-800",
          textColor: "text-purple-700 dark:text-purple-300",
          iconColor: "text-purple-600 dark:text-purple-400",
          pulse: true,
        };
      case "serving":
        return {
          label: "Serving",
          gradient: "from-emerald-500 to-teal-600",
          bgColor: "bg-emerald-50 dark:bg-emerald-900/10",
          borderColor: "border-emerald-200 dark:border-emerald-800",
          textColor: "text-emerald-700 dark:text-emerald-300",
          iconColor: "text-emerald-600 dark:text-emerald-400",
          pulse: true,
        };
      case "completed":
        return {
          label: "Completed",
          gradient: "from-slate-400 to-slate-500",
          bgColor: "bg-slate-50 dark:bg-slate-900/30",
          borderColor: "border-slate-200 dark:border-slate-800",
          textColor: "text-slate-600 dark:text-slate-400",
          iconColor: "text-slate-500 dark:text-slate-500",
          pulse: false,
        };
      case "no_show":
        return {
          label: "No Show",
          gradient: "from-red-500 to-rose-600",
          bgColor: "bg-red-50 dark:bg-red-900/10",
          borderColor: "border-red-200 dark:border-red-800",
          textColor: "text-red-700 dark:text-red-300",
          iconColor: "text-red-600 dark:text-red-400",
          pulse: false,
        };
      case "canceled":
        return {
          label: "Canceled",
          gradient: "from-slate-400 to-slate-500",
          bgColor: "bg-slate-50 dark:bg-slate-900/30",
          borderColor: "border-slate-200 dark:border-slate-800",
          textColor: "text-slate-600 dark:text-slate-400",
          iconColor: "text-slate-500 dark:text-slate-500",
          pulse: false,
        };
      default:
        return {
          label: "Waiting",
          gradient: "from-blue-500 to-cyan-600",
          bgColor: "bg-blue-50 dark:bg-blue-900/10",
          borderColor: "border-blue-200 dark:border-blue-800",
          textColor: "text-blue-700 dark:text-blue-300",
          iconColor: "text-blue-600 dark:text-blue-400",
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
      <Card className="overflow-hidden border-indigo-100 bg-white/80 backdrop-blur-xl shadow-xl dark:border-indigo-900/20 dark:bg-slate-900/80">
        <CardHeader className="border-b border-indigo-50/50 dark:border-indigo-900/10 bg-gradient-to-r from-indigo-50/50 to-purple-50/50 dark:from-indigo-950/20 dark:to-purple-950/20 p-3 sm:p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="flex h-6 w-6 sm:h-10 sm:w-10 items-center justify-center rounded-lg sm:rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg shadow-indigo-500/20">
                <Ticket className="h-3 w-3 sm:h-5 sm:w-5 text-white" />
              </div>
              <div>
                <CardTitle className="flex items-center gap-2 text-xs sm:text-base font-bold text-slate-900 dark:text-slate-100">
                  Recent Tickets
                  {isRefreshing && <RefreshCw className="h-3 w-3 sm:h-3.5 sm:w-3.5 animate-spin text-indigo-500" />}
                </CardTitle>
                <p className="text-[9px] sm:text-xs font-medium text-slate-500 dark:text-slate-400">
                  {enhancedTickets.length} ticket{enhancedTickets.length !== 1 ? "s" : ""} in history
                </p>
              </div>
            </div>
            {enhancedTickets.length > 8 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowAll(!showAll)}
                className="gap-1 rounded-lg text-[9px] sm:text-xs font-semibold text-indigo-600 hover:bg-indigo-50 hover:text-indigo-700 dark:text-indigo-400 dark:hover:bg-indigo-950/50 h-6 sm:h-9 px-2 sm:px-3"
              >
                {showAll ? "Show Less" : `View All (${enhancedTickets.length})`}
                <ChevronRight className={`h-2.5 w-2.5 sm:h-3.5 sm:w-3.5 transition-transform ${showAll ? "rotate-90" : ""}`} />
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-2 sm:p-5">
          <div className="grid gap-2 sm:gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {displayTickets.map((ticket) => {
              const statusConfig = getStatusConfig(ticket.status);
              const isActive = ["waiting", "called", "serving"].includes(ticket.status || "");

              return (
                <button
                  key={ticket.id}
                  onClick={() => openTicket(ticket.id)}
                  type="button"
                  className={cn(
                    "group relative overflow-hidden rounded-lg sm:rounded-2xl border p-2 sm:p-4 text-left transition-all duration-300 hover:-translate-y-1 hover:shadow-lg",
                    statusConfig.borderColor,
                    statusConfig.bgColor,
                    isActive ? "hover:shadow-indigo-500/10" : ""
                  )}
                >
                  {/* Status Badge */}
                  <div className="mb-2 sm:mb-4 flex items-center justify-between">
                    <span className={cn(
                      "inline-flex items-center rounded-full px-1.5 py-0.5 sm:px-2 sm:py-0.5 text-[8px] sm:text-[10px] font-bold uppercase tracking-wider text-white shadow-sm",
                      "bg-gradient-to-r",
                      statusConfig.gradient
                    )}>
                      {statusConfig.pulse && (
                        <span className="mr-1 h-1 w-1 sm:mr-1.5 sm:h-1.5 sm:w-1.5 rounded-full bg-white animate-pulse" />
                      )}
                      {statusConfig.label}
                    </span>
                    <ChevronRight className={cn(
                      "h-2.5 w-2.5 sm:h-4 sm:w-4 opacity-0 transition-all group-hover:opacity-100 group-hover:translate-x-0.5",
                      statusConfig.iconColor
                    )} />
                  </div>

                  {/* Ticket Number */}
                  <div className="mb-2 sm:mb-4">
                    <p className="text-[8px] sm:text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400 mb-0.5">Ticket</p>
                    <p className={cn("font-mono text-lg sm:text-2xl font-black tracking-tight", statusConfig.textColor)}>
                      {ticket.ticketNumber}
                    </p>
                  </div>

                  {/* Active Stats */}
                  {isActive && (ticket.position !== undefined || ticket.waiting !== undefined) && (
                    <div className="mb-2 sm:mb-4 grid grid-cols-2 gap-1.5 sm:gap-2">
                      {ticket.position !== undefined && (
                        <div className="rounded-md sm:rounded-lg bg-white/60 p-1 sm:p-2 dark:bg-black/20">
                          <p className="text-[7px] sm:text-[9px] font-bold uppercase text-slate-500">Position</p>
                          <p className="text-[10px] sm:text-sm font-bold text-slate-900 dark:text-slate-100">#{ticket.position}</p>
                        </div>
                      )}
                      {ticket.waiting !== undefined && (
                        <div className="rounded-md sm:rounded-lg bg-white/60 p-1 sm:p-2 dark:bg-black/20">
                          <p className="text-[7px] sm:text-[9px] font-bold uppercase text-slate-500">Ahead</p>
                          <p className="text-[10px] sm:text-sm font-bold text-slate-900 dark:text-slate-100">{ticket.waiting}</p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Footer Info */}
                  <div className="space-y-0.5 sm:space-y-1.5 border-t border-black/5 pt-1.5 sm:pt-3 dark:border-white/5">
                    <div className="flex items-center gap-1 sm:gap-1.5 text-[10px] sm:text-xs text-slate-600 dark:text-slate-400">
                      <Building2 className="h-2.5 w-2.5 sm:h-3.5 sm:w-3.5 flex-shrink-0 opacity-70" />
                      <span className="truncate font-medium">{ticket.departmentName}</span>
                    </div>
                    <div className="flex items-center gap-1 sm:gap-1.5 text-[9px] sm:text-[11px] text-slate-500 dark:text-slate-500">
                      <Clock className="h-2.5 w-2.5 sm:h-3.5 sm:w-3.5 flex-shrink-0 opacity-70" />
                      <span>
                        {new Date(ticket.createdAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <StudentTicketDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        ticketId={selectedTicketId}
      />
    </>
  );
}
