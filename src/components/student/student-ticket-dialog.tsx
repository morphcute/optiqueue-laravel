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
      <DialogContent className="w-[calc(100vw-1rem)] max-w-[360px] max-h-[95vh] p-0 sm:p-0 border-slate-700/40 bg-slate-900 overflow-hidden">
        <div className="h-full flex flex-col max-h-[95vh] overflow-hidden">
          {/* Header - Fixed */}
          <DialogHeader className="p-4 sm:p-6 border-b border-slate-800 flex-shrink-0">
            <div className="flex items-center justify-center mb-2">
              <div
                className={`flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full transition-all ${
                  isYourTurn
                    ? "bg-emerald-500/20 animate-pulse"
                    : "bg-blue-500/20"
                }`}
              >
                <Sparkles
                  className={`h-5 w-5 sm:h-6 sm:w-6 ${
                    isYourTurn ? "text-emerald-400" : "text-blue-400"
                  }`}
                />
              </div>
            </div>
            <DialogTitle className="text-center text-base sm:text-lg font-bold text-slate-50">
              Your Ticket
            </DialogTitle>
            <DialogDescription className="text-center text-xs text-slate-400">
              Live queue status • Updates every 5s
            </DialogDescription>
          </DialogHeader>

          {/* Content - Full height scrollable */}
          <div className="flex-1 overflow-y-auto overscroll-contain px-3 sm:px-4 scrollbar-thin scrollbar-thumb-slate-600 scrollbar-track-slate-900">
            {loading && !status ? (
              <div className="flex flex-col items-center justify-center py-12">
                <div className="relative">
                  <div className="h-10 w-10 sm:h-12 sm:w-12 animate-spin rounded-full border-4 border-slate-700 border-t-blue-500" />
                  <div className="absolute inset-0 h-10 w-10 sm:h-12 sm:w-12 animate-ping rounded-full border-4 border-blue-500/30" />
                </div>
                <p className="mt-4 text-xs font-medium text-slate-400">
                  Loading ticket...
                </p>
              </div>
            ) : !status ? (
              <div className="rounded-lg border border-slate-700/50 bg-slate-800/30 py-8 text-center">
                <AlertCircle className="mx-auto h-8 w-8 sm:h-10 sm:w-10 text-slate-600 mb-3" />
                <p className="text-sm font-medium text-slate-400">
                  Ticket not available
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  This ticket may have expired
                </p>
              </div>
            ) : (
              <div className="space-y-3 sm:space-y-4 pt-2 pb-8">
                {/* Status Banner */}
                <div
                  className={`relative overflow-hidden rounded-xl border px-3 py-2.5 sm:px-4 sm:py-3 ${
                    isYourTurn
                      ? "border-emerald-500/50 bg-gradient-to-r from-emerald-500/20 to-emerald-500/10"
                      : "border-slate-700/50 bg-slate-800/50"
                  }`}
                >
                  {isYourTurn && (
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-emerald-400/10 to-transparent animate-shimmer" />
                  )}
                  <div className="relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
                    <div
                      className={`flex items-center gap-2 font-semibold ${
                        isYourTurn ? "text-emerald-300" : "text-blue-300"
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      <span>Position #{status.position || 0}</span>
                    </div>
                    <div className="flex items-center gap-2 font-semibold text-amber-300">
                      <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      <span>{status.totalWaiting} in queue</span>
                    </div>
                  </div>
                </div>

                {/* Priority Banners */}
                {isYourTurn && (
                  <div className="relative overflow-hidden rounded-xl sm:rounded-2xl border border-emerald-500/50 bg-gradient-to-r from-emerald-500/30 via-emerald-500/20 to-emerald-500/30 p-3 sm:p-4 shadow-lg shadow-emerald-500/20">
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-emerald-300/20 to-transparent animate-shimmer" />
                    <div className="relative text-center">
                      <p className="text-lg sm:text-2xl font-black uppercase tracking-[0.2em] sm:tracking-[0.3em] text-emerald-300 drop-shadow-[0_0_10px_rgba(52,211,153,0.5)]">
                        NOW SERVING
                      </p>
                      <p className="mt-1 text-[10px] sm:text-xs font-medium text-emerald-200/80">
                        Please proceed to the counter
                      </p>
                    </div>
                  </div>
                )}

                {isCompleted && !isYourTurn && (
                  <div className="relative overflow-hidden rounded-xl sm:rounded-2xl border border-blue-500/50 bg-gradient-to-r from-blue-500/30 via-blue-500/20 to-blue-500/30 p-3 sm:p-4 shadow-lg shadow-blue-500/20">
                    <div className="relative text-center">
                      <p className="text-lg sm:text-2xl font-black uppercase tracking-[0.2em] sm:tracking-[0.3em] text-blue-300 drop-shadow-[0_0_10px_rgba(59,130,246,0.5)]">
                        COMPLETED ✓
                      </p>
                      <p className="mt-1 text-[10px] sm:text-xs font-medium text-blue-200/80">
                        Your transaction has been processed
                      </p>
                    </div>
                  </div>
                )}

                {/* Ticket Number */}
                <div className="relative overflow-hidden rounded-xl sm:rounded-2xl border border-blue-500/30 bg-gradient-to-br from-blue-500/20 via-blue-500/10 to-transparent p-4 sm:p-6 text-center shadow-lg shadow-blue-500/10">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,rgba(59,130,246,0.1),transparent)]" />
                  <div className="relative">
                    <p className="mb-1.5 sm:mb-2 text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.2em] text-blue-400/80">
                      Ticket Number
                    </p>
                    <p className="font-mono text-3xl sm:text-4xl lg:text-5xl font-black tracking-[0.15em] text-blue-300 drop-shadow-[0_0_20px_rgba(59,130,246,0.3)]">
                      {status.ticketNumber}
                    </p>
                    <div className="absolute -left-3 top-1/2 h-12 w-12 sm:h-16 sm:w-16 -translate-y-1/2 rounded-full bg-blue-500/10 blur-2xl" />
                    <div className="absolute -right-3 top-1/2 h-12 w-12 sm:h-16 sm:w-16 -translate-y-1/2 rounded-full bg-blue-500/10 blur-2xl" />
                  </div>
                </div>

                {/* Position Cards */}
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  <div className="group relative overflow-hidden rounded-lg sm:rounded-xl border border-slate-700/50 bg-slate-800/60 p-3 sm:p-4 transition-all hover:border-slate-600/50 hover:bg-slate-800/80">
                    <div className="absolute inset-0 bg-gradient-to-br from-slate-700/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="relative">
                      <p className="mb-1 sm:mb-1.5 text-[9px] sm:text-[10px] font-medium uppercase tracking-wider text-slate-500">
                        Your Position
                      </p>
                      <p className="text-xl sm:text-2xl font-bold text-slate-50">
                        #{status.position || 0}
                      </p>
                    </div>
                  </div>

                  <div className="group relative overflow-hidden rounded-lg sm:rounded-xl border border-slate-700/50 bg-slate-800/60 p-3 sm:p-4 transition-all hover:border-slate-600/50 hover:bg-slate-800/80">
                    <div className="absolute inset-0 bg-gradient-to-br from-slate-700/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="relative">
                      <p className="mb-1 sm:mb-1.5 text-[9px] sm:text-[10px] font-medium uppercase tracking-wider text-slate-500">
                        Ahead of You
                      </p>
                      <p
                        className={`text-xl sm:text-2xl font-bold ${
                          status.waitingAhead === 0
                            ? "text-emerald-400"
                            : "text-slate-50"
                        }`}
                      >
                        {status.waitingAhead}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Status Message */}
                <div
                  className={`text-center rounded-lg px-3 py-2 ${
                    isCompleted
                      ? "bg-blue-500/10 border border-blue-500/30"
                      : isYourTurn
                      ? "bg-emerald-500/10 border border-emerald-500/30"
                      : "bg-slate-800/40"
                  }`}
                >
                  <p
                    className={`text-[11px] sm:text-xs font-medium ${
                      isCompleted
                        ? "text-blue-300"
                        : isYourTurn
                        ? "text-emerald-300"
                        : "text-slate-400"
                    }`}
                  >
                    {waitingText}
                  </p>
                </div>

                {/* Near Turn Warning */}
                {isNearTurn && (
                  <div
                    className={`animate-fade-in rounded-lg sm:rounded-xl border p-3 sm:p-4 ${
                      isYourTurn
                        ? "border-emerald-500/50 bg-gradient-to-br from-emerald-500/20 to-emerald-500/5"
                        : "border-amber-500/40 bg-gradient-to-br from-amber-500/20 to-amber-500/5"
                    }`}
                  >
                    <div className="flex items-start gap-2.5 sm:gap-3">
                      <div className="flex-shrink-0 mt-0.5">
                        <div className="relative flex h-4 w-4 sm:h-5 sm:w-5">
                          <span
                            className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                              isYourTurn ? "bg-emerald-400" : "bg-amber-400"
                            }`}
                          ></span>
                          <AlertCircle
                            className={`relative h-4 w-4 sm:h-5 sm:w-5 ${
                              isYourTurn ? "text-emerald-400" : "text-amber-400"
                            }`}
                          />
                        </div>
                      </div>
                      <div className="flex-1">
                        <p
                          className={`text-xs sm:text-sm font-semibold mb-1 ${
                            isYourTurn ? "text-emerald-200" : "text-amber-200"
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
                          className={`text-[10px] sm:text-[11px] leading-relaxed ${
                            isYourTurn
                              ? "text-emerald-100/90"
                              : "text-amber-100/90"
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

                {/* Service Details */}
                <div className="space-y-2 rounded-lg sm:rounded-xl border border-slate-700/40 bg-slate-800/30 p-3 sm:p-4">
                  <div className="flex items-center gap-2 mb-2 sm:mb-3">
                    <Building2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-500" />
                    <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Service Details
                    </span>
                  </div>

                  <div className="space-y-2 sm:space-y-2.5 text-[11px] sm:text-xs">
                    <div className="flex items-center justify-between gap-2 sm:gap-3">
                      <span className="text-slate-500">Department</span>
                      <span className="max-w-[60%] truncate text-right font-medium text-slate-200">
                        {status.departmentName}
                      </span>
                    </div>
                    <div className="h-px bg-slate-700/50" />
                    <div className="flex items-center justify-between gap-2 sm:gap-3">
                      <span className="text-slate-500">Service</span>
                      <span className="max-w-[60%] truncate text-right font-medium text-slate-200">
                        {status.serviceName}
                      </span>
                    </div>
                    <div className="h-px bg-slate-700/50" />
                    <div className="flex items-center justify-between gap-2 sm:gap-3">
                      <span className="text-slate-500 flex items-center gap-1.5">
                        <Clock className="h-3 w-3" />
                        Joined
                      </span>
                      <span className="text-[10px] sm:text-[11px] text-slate-400">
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
