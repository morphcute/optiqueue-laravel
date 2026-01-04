"use client";

import { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StudentTicketDialog } from "@/components/student/student-ticket-dialog";
import { Clock, Users, Ticket, ChevronRight, ChevronLeft } from "lucide-react";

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
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  // Calculate pagination
  const totalPages = Math.ceil(enhancedTickets.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentTickets = enhancedTickets.slice(startIndex, endIndex);

  // Poll for real-time status updates for ALL tickets (not just active ones)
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
              status: (update.ticketStatus ||
                ticket.status) as RecentTicket["status"],
            };
          }),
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

  // Reset to page 1 when tickets change
  useEffect(() => {
    setCurrentPage(1);
  }, [tickets.length]);

  const openTicket = (id: number) => {
    setSelectedTicketId(id);
    setDialogOpen(true);
  };

  const handlePrevious = () => {
    setCurrentPage((prev) => Math.max(1, prev - 1));
  };

  const handleNext = () => {
    setCurrentPage((prev) => Math.min(totalPages, prev + 1));
  };

  const getStatusConfig = (status?: string) => {
    switch (status) {
      case "called":
        return {
          label: "Called",
          color: "bg-amber-500/15 text-amber-500 border-amber-500/30",
          glow: "shadow-amber-500/20",
          pulse: true,
        };
      case "serving":
        return {
          label: "Serving",
          color: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
          glow: "shadow-emerald-500/20",
          pulse: true,
        };
      case "completed":
        return {
          label: "Completed",
          color: "bg-muted text-muted-foreground border-border",
          glow: "",
          pulse: false,
        };
      case "no_show":
        return {
          label: "No Show",
          color: "bg-red-500/15 text-red-400 border-red-500/30",
          glow: "",
          pulse: false,
        };
      case "canceled":
        return {
          label: "Canceled",
          color: "bg-muted text-muted-foreground border-border",
          glow: "",
          pulse: false,
        };
      default:
        return {
          label: "Waiting",
          color: "bg-primary/15 text-primary border-primary/30",
          glow: "shadow-primary/20",
          pulse: false,
        };
    }
  };

  if (enhancedTickets.length === 0) {
    return (
      <Card className="border border-border bg-card">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm font-semibold">
            <Ticket className="h-4 w-4 text-primary" />
            Recent Tickets
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-6 text-center">
            <div className="mb-3 rounded-full bg-muted p-3">
              <Ticket className="h-6 w-6 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium text-muted-foreground">
              No recent tickets
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Your queue tickets will appear here
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="border border-border bg-card">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-sm font-semibold">
              <Ticket className="h-4 w-4 text-primary" />
              Recent Tickets
            </CardTitle>
            <span className="text-xs text-muted-foreground">
              {enhancedTickets.length}{" "}
              {enhancedTickets.length === 1 ? "ticket" : "tickets"}
            </span>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-1.5">
            {currentTickets.map((ticket) => {
              const statusConfig = getStatusConfig(ticket.status);
              const isActive =
                ticket.status === "waiting" ||
                ticket.status === "called" ||
                ticket.status === "serving";

              return (
                <button
                  key={ticket.id}
                  onClick={() => openTicket(ticket.id)}
                  type="button"
                  className={`group relative w-full overflow-hidden rounded-lg border bg-gradient-to-br text-left text-sm transition-all duration-300 hover:-translate-y-0.5 ${
                    isActive
                      ? "from-background to-muted/70 border-border hover:border-primary/40 hover:shadow-md " +
                        statusConfig.glow
                      : "from-background to-muted/40 border-border hover:border-muted-foreground/40"
                  }`}
                >
                  {isActive && (
                    <div className="absolute inset-0 translate-x-[-100%] bg-gradient-to-r from-transparent via-primary/5 to-transparent transition-transform duration-1000 group-hover:translate-x-[100%]" />
                  )}

                  <div className="relative p-3 sm:p-4">
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="mb-0.5 flex items-center gap-2">
                          <span className="font-mono text-base sm:text-lg font-black tracking-wide text-primary transition-colors group-hover:text-primary/90">
                            {ticket.ticketNumber}
                          </span>
                          {statusConfig.pulse && (
                            <div className="relative flex h-2 w-2 items-center justify-center">
                              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
                              <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
                            </div>
                          )}
                        </div>
                        <p className="truncate text-[11px] sm:text-xs font-medium text-muted-foreground">
                          {ticket.serviceName}
                        </p>
                      </div>

                      <span
                        className={`flex-shrink-0 rounded-full border px-2 py-0.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.12em] ${statusConfig.color}`}
                      >
                        {statusConfig.label}
                      </span>
                    </div>

                    {isActive &&
                      (ticket.position !== undefined ||
                        ticket.waiting !== undefined) && (
                        <div className="mb-2 grid grid-cols-2 gap-1.5 sm:gap-2">
                          {ticket.position !== undefined && (
                            <div className="rounded-md border border-border bg-muted/60 px-2 py-1.5">
                              <p className="mb-0.5 text-[10px] sm:text-[11px] text-muted-foreground">
                                Position
                              </p>
                              <p className="text-sm sm:text-base font-semibold">
                                #{ticket.position}
                              </p>
                            </div>
                          )}
                          {ticket.waiting !== undefined && (
                            <div className="rounded-md border border-border bg-muted/60 px-2 py-1.5">
                              <p className="mb-0.5 flex items-center gap-1 text-[10px] sm:text-[11px] text-muted-foreground">
                                <Users className="h-3 w-3" />
                                Ahead
                              </p>
                              <p
                                className={`text-sm sm:text-base font-semibold ${
                                  ticket.waiting === 0
                                    ? "text-amber-400"
                                    : ""
                                }`}
                              >
                                {ticket.waiting}
                              </p>
                            </div>
                          )}
                        </div>
                      )}

                    <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-border pt-1.5">
                      <div className="min-w-0 flex-1">
                        <p className="mb-0.5 text-[10px] sm:text-[11px] text-muted-foreground">
                          Department
                        </p>
                        <p className="truncate text-[11px] sm:text-xs font-medium">
                          {ticket.departmentName}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
                        <p className="flex items-center gap-1 text-[10px] sm:text-[11px] text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          <span className="hidden xs:inline">
                            {new Date(ticket.createdAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                          <span className="xs:hidden">
                            {new Date(ticket.createdAt).toLocaleTimeString([], {
                              hour: "numeric",
                              minute: "2-digit",
                            })}
                          </span>
                        </p>
                        <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                      </div>
                    </div>
                  </div>

                  {isActive && (
                    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-primary to-transparent" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-border pt-3">
              <Button
                variant="outline"
                size="sm"
                onClick={handlePrevious}
                disabled={currentPage === 1}
                className="h-8 gap-1 text-xs"
              >
                <ChevronLeft className="h-3 w-3" />
                Previous
              </Button>

              <div className="flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground">
                  Page {currentPage} of {totalPages}
                </span>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={handleNext}
                disabled={currentPage === totalPages}
                className="h-8 gap-1 text-xs"
              >
                Next
                <ChevronRight className="h-3 w-3" />
              </Button>
            </div>
          )}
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
