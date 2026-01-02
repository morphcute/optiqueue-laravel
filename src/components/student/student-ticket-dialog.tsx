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
import { Button } from "@/components/ui/button";
import { Users, CheckCircle2 } from "lucide-react";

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
  totalWaiting: number;   // like public page "Waiting: 39"
  position: number;       // this ticket position
  waitingAhead: number;   // people ahead of this ticket
  createdAt: string;
}

export function StudentTicketDialog({
  ticketId,
  open,
  onOpenChange,
}: StudentTicketDialogProps) {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<TicketStatus | null>(null);

  // Poll while open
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

  const isNearTurn = !!status && status.waitingAhead <= 3;

  const waitingText =
    status && status.waitingAhead === 0
      ? "Ikaw na ang susunod."
      : status
      ? `${status.waitingAhead} ${
          status.waitingAhead === 1 ? "person" : "people"
        } waiting ahead.`
      : "";

  return (
    <Dialog open={open} onOpenChange={closeDialog}>
      <DialogContent className="w-full max-w-xs sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-center text-base sm:text-lg font-semibold">
            Your Ticket
          </DialogTitle>
          <DialogDescription className="text-center text-[11px] sm:text-xs text-slate-400">
            Live queue status for this service.
          </DialogDescription>
        </DialogHeader>

        {loading && !status ? (
          <div className="flex flex-col items-center justify-center py-6">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-700 border-t-blue-500" />
            <p className="mt-2 text-xs text-slate-400">Loading ticket...</p>
          </div>
        ) : !status ? (
          <div className="py-6 text-center text-xs text-slate-400">
            Ticket information is not available.
          </div>
        ) : (
          <div className="space-y-4 py-2">
            {/* Header: Served / Waiting like public card */}
            <div className="flex items-center justify-between rounded-lg bg-slate-900/80 px-3 py-2 text-[11px] sm:text-xs">
              <div className="flex items-center gap-1.5 text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span className="font-semibold">
                  Position: #{status.position || 0}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-amber-400">
                <Users className="h-3.5 w-3.5" />
                <span className="font-semibold">
                  Waiting: {status.totalWaiting}
                </span>
              </div>
            </div>

            {/* Ticket Number */}
            <div className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-4 py-4 sm:p-5 text-center">
              <p className="mb-1 text-[11px] sm:text-xs font-medium uppercase tracking-[0.16em] text-blue-300">
                Ticket Number
              </p>
              <p className="font-mono text-3xl sm:text-4xl font-black tracking-[0.15em] text-blue-300">
                {status.ticketNumber}
              </p>
            </div>

            {/* "Ahead of you" cards */}
            <div className="grid grid-cols-2 gap-2 sm:gap-3 text-center">
              <div className="rounded-lg bg-slate-900/80 p-2.5 sm:p-3">
                <p className="mb-1 text-[10px] sm:text-[11px] text-slate-400">
                  Your Position
                </p>
                <p className="text-lg sm:text-xl font-semibold text-slate-50">
                  #{status.position || 0}
                </p>
              </div>
              <div className="rounded-lg bg-slate-900/80 p-2.5 sm:p-3">
                <p className="mb-1 text-[10px] sm:text-[11px] text-slate-400">
                  Ahead of you
                </p>
                <p className="text-lg sm:text-xl font-semibold text-slate-50">
                  {status.waitingAhead}
                </p>
              </div>
            </div>

            <p className="mt-1 text-center text-[11px] sm:text-xs text-slate-400">
              {waitingText}
            </p>

            {isNearTurn && (
              <div className="mt-2 flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-2.5 sm:p-3">
                <svg
                  className="mt-[2px] h-4 w-4 text-amber-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <p className="text-[11px] sm:text-xs text-amber-100">
                  Malapit na turn mo, please be ready sa counter. Huwag lalayo
                  sa area habang naghihintay.
                </p>
              </div>
            )}

            {/* Details */}
            <div className="mt-2 border-t border-slate-800 pt-3 text-[11px] sm:text-xs">
              <div className="flex justify-between gap-3">
                <span className="text-slate-400">Department</span>
                <span className="max-w-[55%] truncate text-right font-medium text-slate-50">
                  {status.departmentName}
                </span>
              </div>
              <div className="mt-1 flex justify-between gap-3">
                <span className="text-slate-400">Service</span>
                <span className="max-w-[55%] truncate text-right font-medium text-slate-50">
                  {status.serviceName}
                </span>
              </div>
              <div className="mt-1 flex justify-between gap-3">
                <span className="text-slate-400">Joined</span>
                <span className="max-w-[55%] text-right text-[10px] text-slate-300">
                  {new Date(status.createdAt).toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        )}

        <Button
          className="mt-2 w-full text-sm"
          onClick={() => closeDialog(false)}
          type="button"
        >
          Close
        </Button>
      </DialogContent>
    </Dialog>
  );
}
