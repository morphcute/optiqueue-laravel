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
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Ticket className="h-4 w-4" />
            </div>
            <h2 className="text-lg font-semibold text-foreground">Recent Tickets</h2>
          </div>
          {enhancedTickets.length > 5 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowAll(!showAll)}
              className="h-8 gap-1 text-xs font-medium text-muted-foreground hover:text-primary"
            >
              {showAll ? "Show Less" : "View All"}
              <ChevronRight className={cn("h-3 w-3 transition-transform", showAll && "rotate-90")} />
            </Button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {displayTickets.map((ticket) => {
            const statusConfig = getStatusConfig(ticket.status);
            const isActive = ["waiting", "called", "serving"].includes(ticket.status || "");

            return (
              <button
                key={ticket.id}
                onClick={() => openTicket(ticket.id)}
                type="button"
                className="group relative flex flex-col gap-3 overflow-hidden rounded-xl border border-border bg-card p-4 text-left transition-all hover:border-primary/50 hover:shadow-md active:scale-[0.98]"
              >
                <div className="flex w-full items-start justify-between">
                  <div className="flex items-center gap-2">
                    <div className={cn("flex h-8 w-8 items-center justify-center rounded-lg border", statusConfig.bgColor, statusConfig.borderColor)}>
                      <Ticket className={cn("h-4 w-4", statusConfig.iconColor)} />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">Ticket #</p>
                      <p className="text-sm font-bold text-foreground">{ticket.ticketNumber}</p>
                    </div>
                  </div>
                  <span className={cn(
                    "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                    statusConfig.bgColor,
                    statusConfig.textColor,
                    "border",
                    statusConfig.borderColor
                  )}>
                    {statusConfig.pulse && (
                      <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
                    )}
                    {statusConfig.label}
                  </span>
                </div>

                <div className="flex w-full items-center justify-between gap-4 border-t border-border pt-3">
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Building2 className="h-3.5 w-3.5" />
                    <span className="truncate max-w-[100px] sm:max-w-[140px]">{ticket.departmentName}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" />
                    <span>
                      {new Date(ticket.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "numeric",
                      })}
                    </span>
                  </div>
                </div>

                {/* Active Status Indicators */}
                {isActive && (ticket.position !== undefined || ticket.waiting !== undefined) && (
                  <div className="mt-1 flex w-full items-center gap-2 rounded-lg bg-muted/50 p-2">
                    {ticket.position !== undefined && (
                      <div className="flex-1 text-center">
                        <p className="text-[10px] font-medium text-muted-foreground uppercase">Position</p>
                        <p className="text-sm font-bold text-foreground">#{ticket.position}</p>
                      </div>
                    )}
                    {ticket.position !== undefined && ticket.waiting !== undefined && (
                      <div className="h-6 w-px bg-border" />
                    )}
                    {ticket.waiting !== undefined && (
                      <div className="flex-1 text-center">
                        <p className="text-[10px] font-medium text-muted-foreground uppercase">Ahead</p>
                        <p className="text-sm font-bold text-foreground">{ticket.waiting}</p>
                      </div>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <StudentTicketDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        ticketId={selectedTicketId}
      />
    </>
  );
}
