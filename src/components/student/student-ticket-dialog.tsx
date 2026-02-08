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
  Clock,
  AlertCircle,
  Sparkles,
  Package,
  Zap,
  TrendingUp,
  CheckCircle2,
  XCircle,
  Bell,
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

  // Load once then SSE for ticket updates (no polling)
  useEffect(() => {
    if (!open || ticketId == null) return;

    const loadOnce = async () => {
      setLoading(true);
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
    loadOnce();

    const es = new EventSource(
      `/api/student/ticket-status/sse?ticketId=${encodeURIComponent(ticketId)}`
    );
    es.addEventListener("status", (e: MessageEvent) => {
      try {
        const data = JSON.parse(e.data);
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
      } catch (err) {
        console.error("Failed to parse ticket-status SSE", err);
      }
    });
    es.onerror = () => es.close();
    return () => es.close();
  }, [open, ticketId]);

  const closeDialog = (v: boolean) => {
    if (!v) setStatus(null);
    onOpenChange(v);
  };

  const isYourTurn = !!status && status.status === "serving";
  const isCompleted = !!status && status.status === "completed";
  const isCanceled = !!status && status.status === "canceled";
  const isNoShow = !!status && status.status === "no_show";
  const isCalled = !!status && status.status === "called";
  const isNearTurn =
    !!status &&
    !isYourTurn &&
    !isCompleted &&
    !isCanceled &&
    !isNoShow &&
    !isCalled &&
    status.waitingAhead <= 3 &&
    status.waitingAhead > 0;

  const getStatusConfig = () => {
    if (isCompleted) {
      return {
        gradient: "from-emerald-500 via-teal-500 to-cyan-500 dark:from-emerald-600 dark:via-teal-600 dark:to-cyan-600",
        icon: CheckCircle2,
        message: "Ticket Completed Successfully",
        iconBg: "bg-emerald-500/20 dark:bg-emerald-500/30",
        iconColor: "text-emerald-600 dark:text-emerald-400",
      };
    }
    if (isCanceled) {
      return {
        gradient: "from-slate-500 via-slate-600 to-slate-700 dark:from-slate-600 dark:via-slate-700 dark:to-slate-800",
        icon: XCircle,
        message: "Ticket Canceled",
        iconBg: "bg-slate-500/20 dark:bg-slate-500/30",
        iconColor: "text-slate-600 dark:text-slate-400",
      };
    }
    if (isNoShow) {
      return {
        gradient: "from-red-500 via-rose-500 to-pink-500 dark:from-red-600 dark:via-rose-600 dark:to-pink-600",
        icon: AlertCircle,
        message: "Marked as No-Show",
        iconBg: "bg-red-500/20 dark:bg-red-500/30",
        iconColor: "text-red-600 dark:text-red-400",
      };
    }
    if (isYourTurn) {
      return {
        gradient: "from-emerald-500 via-green-500 to-teal-500 dark:from-emerald-600 dark:via-green-600 dark:to-teal-600",
        icon: Sparkles,
        message: "You're Being Served Now!",
        iconBg: "bg-emerald-500/20 dark:bg-emerald-500/30",
        iconColor: "text-emerald-600 dark:text-emerald-400",
      };
    }
    if (isCalled) {
      return {
        gradient: "from-purple-500 via-violet-500 to-indigo-500 dark:from-purple-600 dark:via-violet-600 dark:to-indigo-600",
        icon: Bell,
        message: "You've Been Called!",
        iconBg: "bg-purple-500/20 dark:bg-purple-500/30",
        iconColor: "text-purple-600 dark:text-purple-400",
      };
    }
    return {
      gradient: "from-blue-500 via-indigo-500 to-purple-500 dark:from-blue-600 dark:via-indigo-600 dark:to-purple-600",
      icon: Clock,
      message: "Waiting in Queue",
      iconBg: "bg-blue-500/20 dark:bg-blue-500/30",
      iconColor: "text-blue-600 dark:text-blue-400",
    };
  };

  const statusConfig = getStatusConfig();
  const StatusIcon = statusConfig.icon;

  return (
    <Dialog open={open} onOpenChange={closeDialog}>
      <DialogContent className="w-full max-w-[calc(100%-2rem)] sm:max-w-md p-0 border-0 bg-transparent shadow-none overflow-hidden">
        <div className="relative rounded-2xl overflow-hidden bg-background border border-border shadow-2xl">
          {/* Animated gradient background */}
          <div className="absolute inset-0 opacity-30 dark:opacity-20" style={{
            backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 19px, rgba(100,100,100,0.1) 19px, rgba(100,100,100,0.1) 20px), repeating-linear-gradient(90deg, transparent, transparent 19px, rgba(100,100,100,0.1) 19px, rgba(100,100,100,0.1) 20px)'
          }} />
          
          <div className="flex flex-col relative">
            {/* Header with premium gradient - Compact */}
            <DialogHeader className={`relative flex-shrink-0 border-b border-white/20 dark:border-white/10 bg-gradient-to-br ${statusConfig.gradient} px-5 py-5 text-center overflow-hidden`}>
              {/* Animated orbs */}
              <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full blur-3xl" />
              <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/10 rounded-full blur-3xl" />
              
              <div className="relative flex flex-col items-center gap-2">
                <div className="relative">
                  <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${statusConfig.iconBg} backdrop-blur-xl border border-white/20 shadow-lg`}>
                    <StatusIcon className="h-6 w-6 text-white" />
                  </div>
                  {(isYourTurn || isCalled) && (
                    <div className="absolute inset-0 flex h-12 w-12 items-center justify-center">
                      <div className="absolute h-12 w-12 rounded-xl bg-white/50 animate-ping" />
                    </div>
                  )}
                </div>
                
                <DialogTitle className="text-lg font-black text-white drop-shadow-lg">
                  {statusConfig.message}
                </DialogTitle>
                
                <DialogDescription className="flex items-center gap-1.5 text-xs text-white/90 font-medium">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white/75 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-white shadow-lg" />
                  </span>
                  Live updates
                </DialogDescription>
              </div>
            </DialogHeader>

            {/* Content - No scroll, compact */}
            <div className="p-5 bg-background/95 backdrop-blur-sm">
              {loading && !status ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <div className="relative">
                    <div className="h-12 w-12 rounded-full border-4 border-muted animate-spin border-t-primary" />
                    <div className="absolute inset-0 h-12 w-12 rounded-full border-4 border-transparent border-t-purple-600 animate-spin" style={{animationDirection: 'reverse', animationDuration: '1s'}} />
                  </div>
                  <p className="mt-3 text-xs font-bold text-muted-foreground animate-pulse">
                    Loading...
                  </p>
                </div>
              ) : !status ? (
                <div className="rounded-xl border-2 border-dashed border-border bg-muted/30 p-8 text-center">
                  <AlertCircle className="mx-auto mb-3 h-12 w-12 text-muted-foreground/50" />
                  <p className="mb-1 font-bold text-foreground">
                    Ticket Not Available
                  </p>
                  <p className="text-xs text-muted-foreground">
                    This ticket may have expired or been removed.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Ticket Number - Compact Premium */}
                  <div className="relative group">
                    <div className="absolute inset-0 bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 dark:from-blue-600 dark:via-purple-600 dark:to-pink-600 rounded-xl blur-lg opacity-50 group-hover:opacity-75 transition-opacity duration-500 animate-pulse" />
                    <div className="relative rounded-xl border-2 border-white/20 dark:border-white/10 bg-gradient-to-br from-white/90 to-white/70 dark:from-slate-900/90 dark:to-slate-900/70 backdrop-blur-xl p-4 sm:p-6 shadow-xl text-center">
                      <p className="mb-2 text-[10px] font-black uppercase tracking-[0.2em] text-primary flex items-center justify-center gap-1.5">
                        <Zap className="h-3 w-3" />
                        Ticket
                      </p>
                      <p className="font-mono text-4xl sm:text-5xl font-black tracking-wider bg-gradient-to-br from-blue-600 via-purple-600 to-pink-600 dark:from-blue-400 dark:via-purple-400 dark:to-pink-400 bg-clip-text text-transparent drop-shadow-lg">
                        {status.ticketNumber}
                      </p>
                    </div>
                  </div>

                  {/* Stats Grid - Compact */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="relative overflow-hidden rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 dark:from-blue-600 dark:to-cyan-600 p-[2px] shadow-md hover:shadow-lg transition-all duration-300">
                      <div className="rounded-lg bg-background p-2 sm:p-3 text-center h-full">
                        <div className="flex items-center justify-center gap-0.5 mb-1">
                          <TrendingUp className="h-3 w-3 text-blue-600 dark:text-blue-400" />
                          <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-wide text-blue-600 dark:text-blue-400">
                            Position
                          </p>
                        </div>
                        <p className="text-xl sm:text-2xl font-black bg-gradient-to-r from-blue-600 to-cyan-600 dark:from-blue-400 dark:to-cyan-400 bg-clip-text text-transparent">
                          #{status.position || 0}
                        </p>
                      </div>
                    </div>

                    <div className="relative overflow-hidden rounded-lg bg-gradient-to-br from-orange-500 to-amber-500 dark:from-orange-600 dark:to-amber-600 p-[2px] shadow-md hover:shadow-lg transition-all duration-300">
                      <div className="rounded-lg bg-background p-2 sm:p-3 text-center h-full">
                        <div className="flex items-center justify-center gap-0.5 mb-1">
                          <Users className="h-3 w-3 text-orange-600 dark:text-orange-400" />
                          <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-wide text-orange-600 dark:text-orange-400">
                            Ahead
                          </p>
                        </div>
                        <p className={`text-xl sm:text-2xl font-black ${
                          status.waitingAhead === 0
                            ? "bg-gradient-to-r from-emerald-600 to-green-600 dark:from-emerald-400 dark:to-green-400 bg-clip-text text-transparent"
                            : "bg-gradient-to-r from-orange-600 to-amber-600 dark:from-orange-400 dark:to-amber-400 bg-clip-text text-transparent"
                        }`}>
                          {status.waitingAhead}
                        </p>
                      </div>
                    </div>

                    <div className="relative overflow-hidden rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 dark:from-purple-600 dark:to-pink-600 p-[2px] shadow-md hover:shadow-lg transition-all duration-300">
                      <div className="rounded-lg bg-background p-2 sm:p-3 text-center h-full">
                        <div className="flex items-center justify-center gap-0.5 mb-1">
                          <Users className="h-3 w-3 text-purple-600 dark:text-purple-400" />
                          <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-wide text-purple-600 dark:text-purple-400">
                            Total
                          </p>
                        </div>
                        <p className="text-xl sm:text-2xl font-black bg-gradient-to-r from-purple-600 to-pink-600 dark:from-purple-400 dark:to-pink-400 bg-clip-text text-transparent">
                          {status.totalWaiting}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Status Message - Compact */}
                  <div className={`rounded-lg border-2 p-3 text-center text-sm font-bold ${
                    isCompleted
                      ? "border-emerald-200 dark:border-emerald-800 bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/40 dark:to-teal-950/40 text-emerald-700 dark:text-emerald-300"
                      : isCanceled
                      ? "border-slate-200 dark:border-slate-800 bg-gradient-to-r from-slate-50 to-slate-100 dark:from-slate-950/40 dark:to-slate-900/40 text-slate-700 dark:text-slate-300"
                      : isNoShow
                      ? "border-red-200 dark:border-red-800 bg-gradient-to-r from-red-50 to-rose-50 dark:from-red-950/40 dark:to-rose-950/40 text-red-700 dark:text-red-300"
                      : isYourTurn || isCalled
                      ? "border-emerald-200 dark:border-emerald-800 bg-gradient-to-r from-emerald-50 to-green-50 dark:from-emerald-950/40 dark:to-green-950/40 text-emerald-700 dark:text-emerald-300 shadow-md shadow-emerald-500/20"
                      : "border-blue-200 dark:border-blue-800 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/40 dark:to-indigo-950/40 text-blue-700 dark:text-blue-300"
                  }`}>
                    {status.waitingAhead === 0 && !isCompleted && !isCanceled && !isNoShow && !isYourTurn && !isCalled
                      ? "🎯 You're next!"
                      : isYourTurn
                      ? "✨ Proceed to counter"
                      : isCalled
                      ? "🔔 Head to counter now"
                      : isCompleted
                      ? "✅ Completed"
                      : isCanceled
                      ? "❌ Canceled"
                      : isNoShow
                      ? "⚠️ Missed turn"
                      : `${status.waitingAhead} ${status.waitingAhead === 1 ? "person" : "people"} ahead`
                    }
                  </div>

                  {/* Near Turn Warning - Compact */}
                  {isNearTurn && (
                    <div className="relative overflow-hidden rounded-lg border-2 border-yellow-500/30 dark:border-yellow-600/30 bg-gradient-to-r from-yellow-500/20 via-orange-500/20 to-red-500/20 dark:from-yellow-600/20 dark:via-orange-600/20 dark:to-red-600/20 p-3 shadow-md animate-pulse">
                      <div className="flex items-start gap-3">
                        <div className="relative">
                          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-yellow-100 dark:bg-yellow-900/40 shadow-sm">
                            <Clock className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
                          </div>
                          <div className="absolute inset-0 animate-ping">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-yellow-500/50" />
                          </div>
                        </div>
                        <div className="flex-1">
                          <p className="mb-0.5 text-sm font-black text-yellow-900 dark:text-yellow-100">
                            {status.waitingAhead === 1 ? "🔥 You're Next!" : "⚡ Almost Your Turn"}
                          </p>
                          <p className="text-xs leading-relaxed text-yellow-800 dark:text-yellow-200 font-medium">
                            Stay near the counter area.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Service Details - Compact Glass morphism */}
                  <div className="relative overflow-hidden rounded-lg border border-border bg-gradient-to-br from-muted/50 to-muted/30 backdrop-blur-xl p-4 shadow-md">
                    <div className="flex items-center gap-2 border-b border-border pb-2 mb-3">
                      <div className="h-6 w-6 rounded-md bg-primary/10 flex items-center justify-center">
                        <Package className="h-3.5 w-3.5 text-primary" />
                      </div>
                      <span className="text-xs font-black uppercase tracking-wide text-foreground">
                        Details
                      </span>
                    </div>
                    
                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground font-medium">Department</span>
                        <span className="max-w-[60%] truncate text-right font-bold text-foreground">
                          {status.departmentName}
                        </span>
                      </div>
                      
                      <div className="h-px bg-gradient-to-r from-transparent via-border to-transparent" />
                      
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground font-medium">Service</span>
                        <span className="max-w-[60%] truncate text-right font-bold text-foreground">
                          {status.serviceName}
                        </span>
                      </div>
                      
                      <div className="h-px bg-gradient-to-r from-transparent via-border to-transparent" />
                      
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1 text-muted-foreground font-medium">
                          <Clock className="h-3 w-3" />
                          Joined
                        </span>
                        <span className="text-[11px] font-bold text-muted-foreground">
                          {new Date(status.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}