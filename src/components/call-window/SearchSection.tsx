// components/call-window/SearchSection.tsx
"use client";

import { useState, useCallback } from "react";
import { Search, ArrowRight, RotateCcw } from "lucide-react";
import toast from "react-hot-toast";

type SearchedTicket = {
  QueueID: number;
  TicketNumber: string;
  ServiceName: string;
  DepartmentName: string;
  ServiceID: number;
};

interface SearchSectionProps {
  onTicketFound: (ticket: SearchedTicket) => void;
  onTransferClick: () => void;
  onRequeueClick: () => void;
  searchedTicket: SearchedTicket | null;
}

export function SearchSection({ onTicketFound, onTransferClick, onRequeueClick, searchedTicket }: SearchSectionProps) {
  const [searchInput, setSearchInput] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSearch = useCallback(async () => {
    const trimmed = searchInput.trim().toUpperCase();
    if (!trimmed) {
      toast.error("Enter a ticket number (e.g., PAY024)");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(
        `/api/queue/search-ticket?ticket=${encodeURIComponent(trimmed)}`,
        { cache: "no-store" }
      );
      const data = await res.json().catch(() => null);

      if (!res.ok || data?.status !== "success") {
        toast.error(data?.message || "Ticket not found for today");
        return;
      }

      const ticket: SearchedTicket = {
        QueueID: data.ticket.QueueID,
        TicketNumber: data.ticket.TicketNumber,
        ServiceName: data.ticket.ServiceName,
        DepartmentName: data.ticket.DepartmentName,
        ServiceID: data.ticket.ServiceID,
      };

      onTicketFound(ticket);
      toast.success("Ticket found");
    } catch (err) {
      console.error("Failed to search ticket:", err);
      toast.error("Error searching ticket");
    } finally {
      setLoading(false);
    }
  }, [searchInput, onTicketFound]);

  return (
    <div
      className="
        bg-white/90 dark:bg-slate-800/50 
        backdrop-blur-xl 
        border border-slate-200 dark:border-slate-700/50 
        rounded-xl sm:rounded-2xl p-4 sm:p-6 shadow-xl
      "
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-2">
        <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
          Quick Ticket Search
        </h3>
        <span className="text-xs text-slate-600 dark:text-slate-500 bg-slate-100 dark:bg-slate-900/50 px-3 py-1 rounded-full w-fit">
          Today&apos;s tickets only
        </span>
      </div>
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 w-4 h-4 sm:w-5 sm:h-5 text-slate-500" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            placeholder="Enter ticket number (e.g., PAY024)"
            className="
              w-full pl-10 sm:pl-12 pr-4 py-3 sm:py-4 
              bg-white border border-slate-300 
              text-slate-900 placeholder:text-slate-400
              dark:bg-slate-900/50 dark:border-slate-700 
              dark:text-white dark:placeholder:text-slate-500
              focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 
              transition-all text-sm sm:text-base rounded-xl
            "
          />
        </div>
        <button
          onClick={handleSearch}
          disabled={loading}
          className="
            px-6 sm:px-8 py-3 sm:py-4 
            bg-blue-600 hover:bg-blue-500 
            text-white rounded-xl font-bold 
            transition-all hover:scale-105 
            shadow-lg shadow-blue-500/30 
            disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 
            text-sm sm:text-base
          "
        >
          {loading ? "Searching..." : "Search"}
        </button>
      </div>

      {/* Search Results */}
      {searchedTicket && (
        <div
          className="
            mt-4 sm:mt-6 rounded-xl 
            border-2 border-blue-300 dark:border-blue-500/30 
            bg-slate-50/90 dark:bg-slate-900/50 
            p-4 sm:p-6
          "
        >
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mb-1">
                  Ticket Number
                </p>
                <p className="text-xl sm:text-2xl font-black text-blue-700 dark:text-blue-400">
                  {searchedTicket.TicketNumber}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mb-1">
                  Service
                </p>
                <p className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                  {searchedTicket.ServiceName}
                </p>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <p className="text-xs text-slate-600 dark:text-slate-400 mb-1">
                  Department
                </p>
                <p className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">
                  {searchedTicket.DepartmentName}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={onRequeueClick}
                className="
                  flex-1 px-6 py-3
                  bg-white dark:bg-slate-800 
                  border-2 border-emerald-500/30 hover:border-emerald-500
                  text-emerald-700 dark:text-emerald-400 font-bold 
                  rounded-xl transition-all hover:scale-[1.02] 
                  shadow-lg shadow-emerald-500/10
                  flex items-center justify-center gap-2
                  text-sm sm:text-base
                "
              >
                <RotateCcw className="w-5 h-5" />
                Re-Queue (5 min)
              </button>

              <button
                onClick={onTransferClick}
                className="
                  flex-1 px-6 py-3
                  bg-gradient-to-r from-orange-600 to-orange-500 
                  hover:from-orange-500 hover:to-orange-400
                  text-white rounded-xl font-bold 
                  transition-all hover:scale-[1.02] 
                  shadow-xl shadow-orange-500/30 
                  flex items-center justify-center gap-2 
                  text-sm sm:text-base
                "
              >
                <ArrowRight className="w-5 h-5" />
                Transfer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}