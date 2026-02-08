"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Clock, CheckCircle2, AlertCircle, Users } from "lucide-react";
import { LoginSettings } from "@/types/login-settings";

type ApiStatus = "success" | "error";
type TicketStatus = "Waiting" | "Called" | "Missed";

interface ApiTicket {
  QueueID: number;
  TicketNumber: string;
  ServiceName: string;
  DepartmentName: string;
  Called: number;
  Missed: number;
  canceled_by_user: boolean;
  CreatedDateTime: string;
  waitingAhead: number;
}

interface TicketResponse {
  status: ApiStatus;
  message?: string;
  ticket?: ApiTicket;
}

function mapStatus(ticket: ApiTicket): TicketStatus {
  if (ticket.Missed === 1 || ticket.canceled_by_user) return "Missed";
  if (ticket.Called === 1) return "Called";
  return "Waiting";
}

const STATUS_CONFIG: Record<
  TicketStatus,
  { label: string; color: string; bg: string }
> = {
  Waiting: {
    label: "Waiting",
    color: "text-amber-300",
    bg: "bg-amber-500/10",
  },
  Called: {
    label: "Now Serving",
    color: "text-emerald-300",
    bg: "bg-emerald-500/10",
  },
  Missed: {
    label: "Missed",
    color: "text-rose-300",
    bg: "bg-rose-500/10",
  },
};

interface ClientTicketPageProps {
  settings?: LoginSettings | null;
}

export default function ClientTicketPage({ settings }: ClientTicketPageProps) {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? undefined;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ticket, setTicket] = useState<ApiTicket | null>(null);

  const systemName = settings?.title || "Queue System";
  const institutionName = settings?.ticketHeaderLine1 || "Academic Institution";
  const institutionSubName = settings?.ticketHeaderLine2 || "Queue Management System";
  const logoUrl = settings?.logoUrl || "";
  const primaryColor = settings?.primaryColor || "#06b6d4";

  const ticketPageHeading = "Ticket Status";
  const ticketPageMessage = "Keep this page open to track your position in real time.";
  const ticketPageInstruction1 =
    "Keep this page open. It will reflect when your ticket status changes to Now Serving.";
  const ticketPageInstruction2 =
    "When called, proceed to the display screen and listen for your ticket number and counter assignment.";
  const ticketPageInstruction3 =
    "If you miss your turn, your status will change to Missed and you may need to get a new ticket.";

  // Mark QR as scanned - student phone only sees this page
  useEffect(() => {
    if (!token) return;

    const markQRScanned = async () => {
      try {
        await fetch("/api/qr-scan/mark", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });
      } catch (err) {
        console.error("Failed to mark QR as scanned:", err);
      }
    };

    markQRScanned();
  }, [token]);

  const fetchTicket = async (tok: string, signal?: AbortSignal) => {
    const res = await fetch(
      `/api/queue/ticket-status?token=${encodeURIComponent(tok)}`,
      { signal }
    );

    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      throw new Error("Unexpected response from server.");
    }

    const data: TicketResponse = await res.json();

    if (data.status !== "success" || !data.ticket) {
      throw new Error(data.message || "Ticket not found.");
    }

    return data.ticket;
  };

  // Load once then SSE for ticket updates (no polling)
  useEffect(() => {
    if (token === undefined) return;

    if (!token) {
      setError("Missing ticket token.");
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const initialLoad = async () => {
      try {
        const t = await fetchTicket(token, controller.signal);
        setTicket(t);
      } catch (err: any) {
        console.error("Failed to load ticket:", err);
        setError(err.message || "Failed to load ticket.");
      } finally {
        setLoading(false);
      }
    };
    initialLoad();

    const es = new EventSource(
      `/api/queue/ticket-status/sse?token=${encodeURIComponent(token)}`
    );
    es.addEventListener("ticket", (e: MessageEvent) => {
      try {
        const data: TicketResponse = JSON.parse(e.data);
        if (data.status === "success" && data.ticket) setTicket(data.ticket);
      } catch (_) {}
    });
    es.onerror = () => es.close();
    return () => {
      controller.abort();
      es.close();
    };
  }, [token]);

  const status: TicketStatus | null = ticket ? mapStatus(ticket) : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-slate-50 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-3xl">
        <header className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div 
              className="w-10 h-10 rounded-full flex items-center justify-center overflow-hidden bg-white/10 backdrop-blur-sm"
              style={{ 
                background: settings?.primaryColor ? `linear-gradient(135deg, ${settings.primaryColor}, ${settings.accentColor || settings.primaryColor})` : undefined 
              }}
            >
              {logoUrl ? (
                 <img src={logoUrl} alt="Logo" className="w-full h-full object-cover" />
              ) : (
                <span className="font-bold text-white text-lg">Q</span>
              )}
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
                {institutionName}
              </p>
              <p className="text-sm text-slate-300"> 
              </p>
              <p className="text-xs text-slate-500">
                {institutionSubName} · Queue Ticket
              </p>
            </div>
          </div>
        </header>

        <main className="bg-slate-900/60 border border-slate-800 rounded-3xl shadow-[0_0_60px_rgba(15,23,42,0.8)] overflow-hidden">
          <div 
            className="px-8 py-6 border-b border-slate-800 flex items-center justify-between relative overflow-hidden"
          >
             {/* Dynamic background gradient */}
             <div 
                className="absolute inset-0 opacity-20"
                style={{
                  background: `linear-gradient(to right, ${primaryColor}, ${settings?.accentColor || primaryColor})`
                }}
             />
             
            <div className="relative z-10">
              <h1 className="text-xl font-semibold">{ticketPageHeading}</h1>
              <p className="text-xs text-slate-300 mt-1">
                {ticketPageMessage}
              </p>
            </div>
            <Clock className="w-6 h-6 text-slate-200 relative z-10" />
          </div>

          <div className="p-8">
            {loading && (
              <div className="flex flex-col items-center justify-center py-16 gap-4">
                <div 
                  className="w-10 h-10 rounded-full border-2 border-slate-600 animate-spin"
                  style={{ borderTopColor: primaryColor }}
                />
                <p className="text-sm text-slate-400">Loading your ticket…</p>
              </div>
            )}

            {!loading && error && (
              <div className="flex flex-col items-center justify-center py-16 gap-4">
                <AlertCircle className="w-8 h-8 text-rose-400" />
                <p className="text-sm text-rose-200 text-center max-w-sm">
                  {error}
                </p>
              </div>
            )}

            {!loading && !error && ticket && status && (
              <div className="grid gap-8 md:grid-cols-[2fr,1.4fr]">
                {/* left */}
                <section className="flex flex-col gap-6">
                  <div>
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-[0.25em] mb-2">
                      Ticket Number
                    </p>
                    <p 
                      className="text-5xl md:text-6xl font-black tracking-tight drop-shadow-[0_0_25px_rgba(255,255,255,0.1)]"
                      style={{ color: primaryColor }}
                    >
                      {ticket.TicketNumber}
                    </p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-4">
                      <p className="text-[0.7rem] font-semibold text-slate-400 uppercase tracking-[0.2em] mb-1">
                        Department
                      </p>
                      <p className="text-sm font-medium text-slate-100">
                        {ticket.DepartmentName}
                      </p>
                    </div>
                    <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-4">
                      <p className="text-[0.7rem] font-semibold text-slate-400 uppercase tracking-[0.2em] mb-1">
                        Service
                      </p>
                      <p className="text-sm font-medium text-slate-100">
                        {ticket.ServiceName}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div
                      className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium border border-transparent ${
                        STATUS_CONFIG[status].bg
                      } ${STATUS_CONFIG[status].color}`}
                    >
                      {status === "Waiting" && (
                        <Clock className="w-3 h-3" />
                      )}
                      {status === "Called" && (
                        <CheckCircle2 className="w-3 h-3" />
                      )}
                      {status === "Missed" && (
                        <AlertCircle className="w-3 h-3" />
                      )}
                      <span>{STATUS_CONFIG[status].label}</span>
                    </div>

                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs text-slate-300 bg-slate-800/80 border border-slate-700">
                      <Users 
                        className="w-3 h-3" 
                        style={{ color: primaryColor }}
                      />
                      <span>
                        {ticket.waitingAhead}{" "}
                        {ticket.waitingAhead === 1 ? "person" : "people"} ahead
                      </span>
                    </div>
                  </div>

                  <div className="text-[0.72rem] text-slate-500">
                    Created:{" "}
                    {new Date(ticket.CreatedDateTime).toLocaleString("en-US", {
                      year: "numeric",
                      month: "short",
                      day: "2-digit",
                      hour: "2-digit",
                      minute: "2-digit",
                      hour12: true,
                    })}
                  </div>
                </section>

                {/* right */}
                <aside className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 flex flex-col gap-4">
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-[0.2em] mb-1">
                    What to expect
                  </p>
                  <ul className="space-y-3 text-sm text-slate-300">
                    <li className="flex gap-3">
                      <span 
                        className="mt-1 h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: primaryColor }}
                      />
                      <span>
                        {ticketPageInstruction1}
                      </span>
                    </li>
                    <li className="flex gap-3">
                      <span 
                        className="mt-1 h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: primaryColor }}
                      />
                      <span>
                        {ticketPageInstruction2}
                      </span>
                    </li>
                    <li className="flex gap-3">
                      <span 
                        className="mt-1 h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: primaryColor }}
                      />
                      <span>
                        {ticketPageInstruction3}
                      </span>
                    </li>
                  </ul>

                  <div className="mt-2 text-[0.7rem] text-slate-500">
                    For assistance, please approach the nearest service counter.
                  </div>
                </aside>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
