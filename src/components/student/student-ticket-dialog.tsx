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
  Clock,
  AlertCircle,
  Building2,
  Sparkles,
  X,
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
  const isCanceled = !!status && status.status === "canceled";
  const isNoShow = !!status && status.status === "no_show";
  const isNearTurn =
    !!status &&
    !isYourTurn &&
    !isCompleted &&
    !isCanceled &&
    !isNoShow &&
    status.waitingAhead <= 3 &&
    status.waitingAhead > 0;

  const waitingText = !status
    ? ""
    : isCompleted
    ? "Your ticket has been completed"
    : isCanceled
    ? "This ticket was canceled"
    : isNoShow
    ? "Marked as no-show"
    : isYourTurn
    ? "You are now being served"
    : `${status.waitingAhead} ${
        status.waitingAhead === 1 ? "person" : "people"
      } waiting ahead.`;

  return (
    <Dialog open={open} onOpenChange={closeDialog}>
      {/* smaller, responsive dialog: near-full width on mobile, max-w-md on larger screens [web:90][web:93] */}
      <DialogContent className="w-full max-w-[calc(100%-2rem)] rounded-2xl border border-slate-200 bg-white p-0 sm:max-w-md dark:border-slate-800 dark:bg-slate-900">
        <div className="flex max-h-[85vh] flex-col overflow-hidden">
          {/* Header */}
          <DialogHeader className="relative flex-shrink-0 border-b border-slate-200 bg-gradient-to-br from-indigo-600 via-indigo-500 to-purple-600 px-4 py-5 text-center dark:border-slate-800">
            
            <div className="flex flex-col items-center gap-2">
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-xl ${
                  isYourTurn
                    ? "bg-emerald-500"
                    : isCompleted
                    ? "bg-sky-500"
                    : "bg-purple-500"
                }`}
              >
                <Sparkles className="h-6 w-6 text-white" />
              </div>
              <DialogTitle className="text-lg font-bold text-white">
                Your Ticket
              </DialogTitle>
              <DialogDescription className="flex items-center gap-2 text-xs text-indigo-100">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                </span>
                Live updates every 5 seconds
              </DialogDescription>
            </div>
          </DialogHeader>

          {/* Content */}
          <div className="flex-1 overflow-y-auto px-4 py-4 text-sm scrollbar-thin scrollbar-track-slate-100 scrollbar-thumb-slate-300 dark:scrollbar-track-slate-800 dark:scrollbar-thumb-slate-600">
            {loading && !status ? (
              <div className="flex flex-col items-center justify-center py-10">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-indigo-500 dark:border-slate-700 dark:border-t-indigo-400" />
                <p className="mt-4 text-xs font-medium text-slate-600 dark:text-slate-400">
                  Loading your ticket...
                </p>
              </div>
            ) : !status ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center dark:border-slate-800 dark:bg-slate-800/50">
                <AlertCircle className="mx-auto mb-3 h-8 w-8 text-slate-400" />
                <p className="mb-1 text-sm font-semibold text-slate-900 dark:text-slate-50">
                  Ticket not available
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  This ticket may have expired or been removed.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Ticket number */}
                <div className="rounded-xl border border-indigo-200 bg-gradient-to-br from-indigo-50 via-purple-50 to-white px-4 py-5 text-center dark:border-indigo-900/40 dark:from-indigo-950/40 dark:via-purple-950/30 dark:to-slate-900">
                  <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-300">
                    Ticket Number
                  </p>
                  <p className="font-mono text-4xl font-black tracking-[0.18em] text-indigo-700 dark:text-indigo-200">
                    {status.ticketNumber}
                  </p>
                </div>

                {/* Basic stats */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-lg border border-slate-200 bg-white p-3 text-center text-xs shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Position
                    </p>
                    <p className="text-xl font-bold text-slate-900 dark:text-slate-50">
                      #{status.position || 0}
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-3 text-center text-xs shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <p className="mb-1 flex items-center justify-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      <Users className="h-3 w-3" />
                      Ahead
                    </p>
                    <p
                      className={`text-xl font-bold ${
                        status.waitingAhead === 0
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-slate-900 dark:text-slate-50"
                      }`}
                    >
                      {status.waitingAhead}
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-3 text-center text-xs shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <p className="mb-1 flex items-center justify-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      <Users className="h-3 w-3" />
                      Total
                    </p>
                    <p className="text-xl font-bold text-slate-900 dark:text-slate-50">
                      {status.totalWaiting}
                    </p>
                  </div>
                </div>

                {/* Waiting text */}
                <div
                  className={`rounded-lg border px-3 py-3 text-center text-xs ${
                    isCompleted || isCanceled || isNoShow
                      ? "border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-800/50"
                      : isYourTurn
                      ? "border-emerald-200 bg-emerald-50 dark:border-emerald-900/40 dark:bg-emerald-950/40"
                      : "border-blue-200 bg-blue-50 dark:border-blue-900/40 dark:bg-blue-950/40"
                  }`}
                >
                  <p
                    className={`font-medium ${
                      isCompleted || isCanceled || isNoShow
                        ? "text-slate-700 dark:text-slate-300"
                        : isYourTurn
                        ? "text-emerald-700 dark:text-emerald-300"
                        : "text-blue-700 dark:text-blue-300"
                    }`}
                  >
                    {waitingText}
                  </p>
                </div>

                {/* Near turn warning */}
                {isNearTurn && !isCompleted && !isCanceled && !isNoShow && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs dark:border-amber-900/40 dark:bg-amber-950/40">
                    <div className="flex items-start gap-3">
                      <div className="mt-[2px] flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md bg-amber-100 dark:bg-amber-900/40">
                        <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                      </div>
                      <div>
                        <p className="mb-1 text-xs font-semibold text-amber-900 dark:text-amber-100">
                          {status.waitingAhead === 1
                            ? "You're next in line!"
                            : "Almost your turn"}
                        </p>
                        <p className="leading-snug text-[11px] text-amber-800 dark:text-amber-200">
                          Please stay near the counter area. Your turn is coming
                          soon and you&apos;ll be called shortly.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Service details */}
                <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs dark:border-slate-800 dark:bg-slate-800/50">
                  <div className="flex items-center gap-2 border-b border-slate-200 pb-3 text-[11px] font-semibold uppercase tracking-wide text-slate-600 dark:border-slate-700 dark:text-slate-300">
                    <Building2 className="h-4 w-4" />
                    Service Details
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-slate-600 dark:text-slate-400">
                        Department
                      </span>
                      <span className="max-w-[60%] truncate text-right font-semibold text-slate-900 dark:text-slate-50">
                        {status.departmentName}
                      </span>
                    </div>
                    <div className="h-px bg-slate-200 dark:bg-slate-700" />
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-slate-600 dark:text-slate-400">
                        Service
                      </span>
                      <span className="max-w-[60%] truncate text-right font-semibold text-slate-900 dark:text-slate-50">
                        {status.serviceName}
                      </span>
                    </div>
                    <div className="h-px bg-slate-200 dark:bg-slate-700" />
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex items-center gap-1 text-slate-600 dark:text-slate-400">
                        <Clock className="h-3.5 w-3.5" />
                        Joined
                      </span>
                      <span className="text-[11px] text-slate-600 dark:text-slate-400">
                        {new Date(status.createdAt).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Optional footer close button removed to avoid redundancy */}
        </div>
      </DialogContent>
    </Dialog>
  );
}
