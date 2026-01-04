// src/components/student/student-ticket-dialog.tsx
"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Users,
  CheckCircle2,
  Clock,
  AlertCircle,
  Building2,
  Sparkles,
} from "lucide-react";
import { ThemeToggle } from "@/components/ui/theme-toggle";

interface StudentTicketDialogProps {
  ticketId: number | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface TicketStatus {
  ticketId: number;
  ticketNumber: string;
  departmentName: string;
  serviceName: string;
  totalWaiting: number;
  position: number;
  waitingAhead: number;
  createdAt: string;
  status?: string;
}

export function StudentTicketDialog({
  ticketId,
  open,
  onOpenChange,
}: StudentTicketDialogProps) {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<TicketStatus | null>(null);

  useEffect(() => {
    if (!open || ticketId == null) return;

    let interval: NodeJS.Timeout;

    const load = async () => {
      try {
        const res = await fetch(
          `/api/student/ticket-status?ticketId=${ticketId}`,
          { cache: "no-store" },
        );
        const data = await res.json();
        if (data.status === "success") {
          setStatus({
            ticketId: data.ticketId,
            ticketNumber: data.ticketNumber,
            departmentName: data.departmentName,
            serviceName: data.serviceName,
            totalWaiting: data.totalWaiting,
            position: data.position,
            waitingAhead: data.waitingAhead,
            createdAt: data.createdAt,
            status: data.ticketStatus,
          });
        }
      } catch (e) {
        console.error("Failed to load ticket status", e);
      } finally {
        setLoading(false);
      }
    };

    setLoading(true);
    load();
    interval = setInterval(load, 5000);

    return () => clearInterval(interval);
  }, [open, ticketId]);

  const closeDialog = (v: boolean) => {
    if (!v) setStatus(null);
    onOpenChange(v);
  };

  const isYourTurn = !!status && status.status === "serving";
  const isCompleted = !!status && status.status === "completed";
  const isNearTurn =
    !!status &&
    !isYourTurn &&
    !isCompleted &&
    status.waitingAhead <= 3 &&
    status.waitingAhead > 0;

  const waitingText = !status
    ? ""
    : isCompleted
    ? "Your ticket has been completed"
    : isYourTurn
    ? "You are now being served"
    : `${status.waitingAhead} ${
        status.waitingAhead === 1 ? "person" : "people"
      } waiting ahead.`;

  return (
    <Dialog open={open} onOpenChange={closeDialog}>
      <DialogContent className="w-[calc(100vw-1rem)] max-w-[360px] max-h-[95vh] p-0 sm:p-0 border border-border bg-card text-foreground overflow-hidden">
        <div className="flex h-full max-h-[95vh] flex-col overflow-hidden">
          {/* Header */}
          <DialogHeader className="flex-shrink-0 border-b border-border p-4 sm:p-6">
            <div className="mb-2 flex items-center justify-center">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-full sm:h-12 sm:w-12 transition-all ${
                  isYourTurn
                    ? "bg-emerald-500/20 animate-pulse"
                    : "bg-primary/15"
                }`}
              >
                <Sparkles
                  className={`h-5 w-5 sm:h-6 sm:w-6 ${
                    isYourTurn ? "text-emerald-400" : "text-primary"
                  }`}
                />
              </div>
            </div>
            <div className="absolute right-4 top-4">
              <ThemeToggle />
            </div>
            <DialogTitle className="text-center text-base font-bold sm:text-lg text-foreground">
              Your Ticket
            </DialogTitle>
            <DialogDescription className="text-center text-xs text-muted-foreground">
              Live queue status • Updates every 5s
            </DialogDescription>
          </DialogHeader>

          {/* Content */}
          <div className="flex-1 overflow-y-auto overscroll-contain px-3 sm:px-4 scrollbar-thin scrollbar-thumb-muted-foreground/60 scrollbar-track-muted">
            {loading && !status ? (
              <div className="flex flex-col items-center justify-center py-12">
                <div className="relative">
                  <div className="h-10 w-10 animate-spin rounded-full border-4 border-muted border-t-primary sm:h-12 sm:w-12" />
                  <div className="absolute inset-0 h-10 w-10 animate-ping rounded-full border-4 border-primary/30 sm:h-12 sm:w-12" />
                </div>
                <p className="mt-4 text-xs font-medium text-muted-foreground">
                  Loading ticket...
                </p>
              </div>
            ) : !status ? (
              <div className="rounded-lg border border-border bg-muted/40 py-8 text-center">
                <AlertCircle className="mx-auto mb-3 h-8 w-8 text-muted-foreground sm:h-10 sm:w-10" />
                <p className="text-sm font-medium text-foreground">
                  Ticket not available
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  This ticket may have expired
                </p>
              </div>
            ) : (
              <div className="space-y-3 pt-2 pb-8 sm:space-y-4">
                {/* Status Banner */}
                <div
                  className={`relative overflow-hidden rounded-xl border px-3 py-2.5 sm:px-4 sm:py-3 ${
                    isYourTurn
                      ? "border-emerald-500/50 bg-gradient-to-r from-emerald-500/20 to-emerald-500/10"
                      : "border-border bg-muted/70"
                  }`}
                >
                  {isYourTurn && (
                    <div className="animate-shimmer absolute inset-0 bg-gradient-to-r from-transparent via-emerald-400/10 to-transparent" />
                  )}
                  <div className="relative flex flex-col items-start justify-between gap-2 text-xs sm:flex-row sm:items-center">
                    <div
                      className={`flex items-center gap-2 font-semibold ${
                        isYourTurn ? "text-emerald-300" : "text-primary"
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      <span>Position #{status.position || 0}</span>
                    </div>
                    <div className="flex items-center gap-2 font-semibold text-amber-400">
                      <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      <span>{status.totalWaiting} in queue</span>
                    </div>
                  </div>
                </div>

                {/* Priority banners */}
                {isYourTurn && (
                  <div className="relative overflow-hidden rounded-xl border border-emerald-500/50 bg-gradient-to-r from-emerald-500/30 via-emerald-500/20 to-emerald-500/30 p-3 shadow-lg shadow-emerald-500/20 sm:rounded-2xl sm:p-4">
                    <div className="animate-shimmer absolute inset-0 bg-gradient-to-r from-transparent via-emerald-300/20 to-transparent" />
                    <div className="relative text-center">
                      <p className="text-lg font-black uppercase tracking-[0.2em] text-emerald-300 drop-shadow-[0_0_10px_rgba(52,211,153,0.5)] sm:text-2xl sm:tracking-[0.3em]">
                        NOW SERVING
                      </p>
                      <p className="mt-1 text-[10px] font-medium text-emerald-200/80 sm:text-xs">
                        Please proceed to the counter
                      </p>
                    </div>
                  </div>
                )}

                {isCompleted && !isYourTurn && (
                  <div className="relative overflow-hidden rounded-xl border border-primary/50 bg-gradient-to-r from-primary/30 via-primary/20 to-primary/30 p-3 shadow-lg shadow-primary/20 sm:rounded-2xl sm:p-4">
                    <div className="relative text-center">
                      <p className="text-lg font-black uppercase tracking-[0.2em] text-primary-foreground drop-shadow-[0_0_10px_rgba(59,130,246,0.5)] sm:text-2xl sm:tracking-[0.3em]">
                        COMPLETED ✓
                      </p>
                      <p className="mt-1 text-[10px] font-medium text-primary-foreground/80 sm:text-xs">
                        Your transaction has been processed
                      </p>
                    </div>
                  </div>
                )}

                {/* Ticket Number */}
                <div className="relative overflow-hidden rounded-xl border border-primary/30 bg-gradient-to-br from-primary/20 via-primary/10 to-transparent p-4 text-center shadow-lg shadow-primary/10 sm:rounded-2xl sm:p-6">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,rgba(59,130,246,0.1),transparent)]" />
                  <div className="relative">
                    <p className="mb-1.5 text-[9px] font-bold uppercase tracking-[0.2em] text-primary sm:mb-2 sm:text-[10px]">
                      Ticket Number
                    </p>
                    <p className="font-mono text-3xl font-black tracking-[0.15em] text-primary sm:text-4xl lg:text-5xl">
                      {status.ticketNumber}
                    </p>
                  </div>
                </div>

                {/* Position cards */}
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  <div className="group relative overflow-hidden rounded-lg border border-border bg-card p-3 transition-all hover:border-muted-foreground/40 hover:bg-muted sm:rounded-xl sm:p-4">
                    <div className="absolute inset-0 bg-gradient-to-br from-muted/80 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                    <div className="relative">
                      <p className="mb-1 text-[9px] font-medium uppercase tracking-wider text-muted-foreground sm:mb-1.5 sm:text-[10px]">
                        Your Position
                      </p>
                      <p className="text-xl font-bold text-foreground sm:text-2xl">
                        #{status.position || 0}
                      </p>
                    </div>
                  </div>

                  <div className="group relative overflow-hidden rounded-lg border border-border bg-card p-3 transition-all hover:border-muted-foreground/40 hover:bg-muted sm:rounded-xl sm:p-4">
                    <div className="absolute inset-0 bg-gradient-to-br from-muted/80 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                    <div className="relative">
                      <p className="mb-1 text-[9px] font-medium uppercase tracking-wider text-muted-foreground sm:mb-1.5 sm:text-[10px]">
                        Ahead of You
                      </p>
                      <p
                        className={`text-xl font-bold sm:text-2xl ${
                          status.waitingAhead === 0
                            ? "text-emerald-400"
                            : "text-foreground"
                        }`}
                      >
                        {status.waitingAhead}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Status message */}
                <div
                  className={`rounded-lg px-3 py-2 text-center ${
                    isCompleted
                      ? "border border-primary/40 bg-primary/10"
                      : isYourTurn
                      ? "border border-emerald-500/40 bg-emerald-500/10"
                      : "bg-muted/80"
                  }`}
                >
                  <p
                    className={`text-[11px] font-medium sm:text-xs ${
                      isCompleted
                        ? "text-primary"
                        : isYourTurn
                        ? "text-emerald-300"
                        : "text-foreground"
                    }`}
                  >
                    {waitingText}
                  </p>
                </div>

                {/* Near turn warning */}
                {isNearTurn && (
                  <div
                    className={`animate-fade-in rounded-lg border p-3 sm:rounded-xl sm:p-4 ${
                      isYourTurn
                        ? "border-emerald-500/50 bg-gradient-to-br from-emerald-500/20 to-emerald-500/5"
                        : "border-amber-500/40 bg-gradient-to-br from-amber-500/20 to-amber-500/5"
                    }`}
                  >
                    <div className="flex items-start gap-2.5 sm:gap-3">
                      <div className="mt-0.5 flex-shrink-0">
                        <div className="relative flex h-4 w-4 sm:h-5 sm:w-5">
                          <span
                            className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${
                              isYourTurn ? "bg-emerald-400" : "bg-amber-400"
                            }`}
                          />
                          <AlertCircle
                            className={`relative h-4 w-4 sm:h-5 sm:w-5 ${
                              isYourTurn ? "text-emerald-500 dark:text-emerald-400" : "text-amber-500 dark:text-amber-400"
                            }`}
                          />
                        </div>
                      </div>
                      <div className="flex-1">
                        <p
                          className={`mb-1 text-xs font-semibold sm:text-sm ${
                            isYourTurn ? "text-emerald-700 dark:text-emerald-200" : "text-amber-700 dark:text-amber-200"
                          }`}
                        >
                          {isYourTurn
                            ? "NOW SERVING 🎯"
                            : status.waitingAhead === 1
                            ? "You're next! ⏰"
                            : status.waitingAhead === 2
                            ? "Almost your turn! 📍"
                            : "Get ready! 🔔"}
                        </p>
                        <p
                          className={`text-[10px] leading-relaxed sm:text-[11px] ${
                            isYourTurn
                              ? "text-emerald-800 dark:text-emerald-100/90"
                              : "text-amber-800 dark:text-amber-100/90"
                          }`}
                        >
                          {isYourTurn
                            ? "Please proceed to the counter immediately. Your ticket is being called."
                            : "Please stay near the counter area and be ready when your number is called."}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Service details */}
                <div className="space-y-2 rounded-lg border border-border bg-muted/40 p-3 sm:rounded-xl sm:p-4">
                  <div className="mb-2 flex items-center gap-2 sm:mb-3">
                    <Building2 className="h-3.5 w-3.5 text-muted-foreground sm:h-4 sm:w-4" />
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground sm:text-xs">
                      Service Details
                    </span>
                  </div>

                  <div className="space-y-2 text-[11px] sm:space-y-2.5 sm:text-xs">
                    <div className="flex items-center justify-between gap-2 sm:gap-3">
                      <span className="text-muted-foreground">Department</span>
                      <span className="max-w-[60%] truncate text-right font-medium text-foreground">
                        {status.departmentName}
                      </span>
                    </div>
                    <div className="h-px bg-border" />
                    <div className="flex items-center justify-between gap-2 sm:gap-3">
                      <span className="text-muted-foreground">Service</span>
                      <span className="max-w-[60%] truncate text-right font-medium text-foreground">
                        {status.serviceName}
                      </span>
                    </div>
                    <div className="h-px bg-border" />
                    <div className="flex items-center justify-between gap-2 sm:gap-3">
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        Joined
                      </span>
                      <span className="text-[10px] text-muted-foreground sm:text-[11px]">
                        {new Date(status.createdAt).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}