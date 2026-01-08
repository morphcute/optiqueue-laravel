"use client";

import {
  Suspense,
  useEffect,
  useMemo,
  useState,
  useCallback,
} from "react";
import { useSearchParams } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import {
  Phone,
  PhoneForwarded,
  ArrowRight,
  Users,
  ClipboardList,
  Search,
  Bell,
  Clock,
  Activity,
} from "lucide-react";

type SearchedTicket = {
  QueueID: number;
  TicketNumber: string;
  ServiceName: string;
  DepartmentName: string;
  ServiceID: number;
};

function CallWindowContent() {
  const searchParams = useSearchParams();
  const userid = searchParams.get("userid");
  const counterid = searchParams.get("counterid");
  const serviceid = searchParams.get("serviceid");

  const [counterName, setCounterName] = useState("Counter");
  const [serviceName, setServiceName] = useState("Service");
  const [totalQueue, setTotalQueue] = useState(0);
  const [served, setServed] = useState(0);
  const [avgTime, setAvgTime] = useState("4.2");

  const [nowServing, setNowServing] = useState("");
  const [queueId, setQueueId] = useState<number | null>(null);
  const [times, setTimes] = useState(3);

  const [services, setServices] = useState<any[]>([]);
  const [assignedServices, setAssignedServices] = useState<any[]>([]);
  const [selectedService, setSelectedService] = useState<string | null>(serviceid);

  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferServiceId, setTransferServiceId] = useState("");

  const [searchTicketInput, setSearchTicketInput] = useState("");
  const [searchedTicket, setSearchedTicket] = useState<SearchedTicket | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);

  const [pulseAnimation, setPulseAnimation] = useState(false);
  const [sessionTime, setSessionTime] = useState(0);

  const ids = useMemo(
    () => ({
      usersID: userid ? Number(userid) : 0,
      counterID: counterid ? Number(counterid) : 0,
    }),
    [userid, counterid]
  );

  const hasRequiredIds = ids.usersID > 0 && ids.counterID > 0;

  // Session timer
  useEffect(() => {
    const interval = setInterval(() => {
      setSessionTime((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, "0")}:${mins
      .toString()
      .padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Fetch counter details
  useEffect(() => {
    if (!counterid) return;

    const fetchCounterDetails = async () => {
      try {
        const res = await fetch(`/api/counters/${counterid}/details`, {
          cache: "no-store",
        });
        const data = await res.json();

        if (data.status === "success") {
          setCounterName(data.counterName || "Counter");
          setServiceName(data.assignedServiceName || "Service");
          setTotalQueue(data.totalQueue || 0);
          setServed(data.totalServed || 0);
        }
      } catch (err) {
        console.error("Failed to fetch counter details:", err);
      }
    };

    fetchCounterDetails();
  }, [counterid]);

  // Fetch assigned services (poll)
  useEffect(() => {
    if (!counterid) return;

    const fetchAssignedServices = async () => {
      try {
        const res = await fetch(
          `/api/counters/${counterid}/assigned-services`,
          { cache: "no-store" }
        );
        const data = await res.json();

        if (data.status === "success") {
          setAssignedServices(data.data || []);

          setSelectedService((prev) => {
            if (prev) return prev;
            return (data.data || []).length > 0
              ? String(data.data[0].id)
              : null;
          });
        }
      } catch (err) {
        console.error("Failed to fetch assigned services:", err);
      }
    };

    fetchAssignedServices();
    const interval = setInterval(fetchAssignedServices, 3000);
    return () => clearInterval(interval);
  }, [counterid]);

  // Fetch all services for transfer
  useEffect(() => {
    const fetchServices = async () => {
      try {
        const res = await fetch("/api/services", { cache: "no-store" });
        const data = await res.json();
        setServices(data.services || []);
      } catch (err) {
        console.error("Failed to fetch services:", err);
      }
    };

    fetchServices();
  }, []);

  // Update queue info (poll)
  useEffect(() => {
    if (!counterid) return;

    const updateQueueInfo = async () => {
      try {
        const res = await fetch(
          `/api/counters/${counterid}/queue-stats`,
          { cache: "no-store" }
        );
        const data = await res.json();

        if (data.status === "success") {
          setTotalQueue(data.totalQueue || 0);
          setServed(data.served || 0);
        }
      } catch (err) {
        console.error("Failed to fetch queue stats:", err);
      }
    };

    updateQueueInfo();
    const interval = setInterval(updateQueueInfo, 1000);
    return () => clearInterval(interval);
  }, [counterid]);

  const handleCallNext = useCallback(async () => {
    if (!hasRequiredIds) {
      toast.error("Missing user or counter ID");
      return;
    }

    try {
      const res = await fetch("/api/queue/call", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          usersID: ids.usersID,
          counterid: ids.counterID,
          serviceid: selectedService ? Number(selectedService) : null,
        }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        toast.error(data?.message || `Error calling ticket (${res.status})`);
        return;
      }

      if (data?.status === "empty") {
        toast("No tickets in queue", { icon: "ℹ️" });
        return;
      }

      if (data?.status === "success") {
        setQueueId(data.queueid);

        const full =
          data.FullTicketNumber ??
          (data.Prefix ? `${data.Prefix}${data.TicketNumber}` : data.TicketNumber);

        setNowServing(full || "N/A");
        setTimes(3);
        setPulseAnimation(true);
        setTimeout(() => setPulseAnimation(false), 1000);
        toast.success("Ticket called successfully!");
        return;
      }

      toast.error(data?.message || "Failed to call ticket");
    } catch (err) {
      console.error("Failed to call next:", err);
      toast.error("Network error - please try again");
    }
  }, [hasRequiredIds, ids.counterID, ids.usersID, selectedService]);

  const markAsMissed = useCallback(async () => {
    if (!queueId) return;

    try {
      const res = await fetch(`/api/queue/missed`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ queueid: queueId }),
      });

      if (res.ok) {
        toast.error("Ticket marked as missed");
        setTimes(3);
        setQueueId(null);
        setNowServing("");
        setTimeout(() => handleCallNext(), 800);
      } else {
        toast.error("Failed to mark as missed");
      }
    } catch (err) {
      console.error("Failed to mark as missed:", err);
      toast.error("Network error - please try again");
    }
  }, [queueId, handleCallNext]);

  const handleCallAgain = useCallback(async () => {
    if (!queueId) {
      toast.error("No ticket is currently being served");
      return;
    }

    if (times <= 0) {
      toast.error("Maximum call attempts reached");
      await markAsMissed();
      return;
    }

    try {
      const payload = {
        usersID: Number(userid || 0),
        queueid: queueId,
        counterid: Number(counterid || 0),
      };

      const res = await fetch(`/api/queue/call-again`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        toast.error(data?.message || `Error recalling ticket (${res.status})`);
        return;
      }

      if (data?.status === "success") {
        setTimes((t) => t - 1);

        const full =
          data.FullTicketNumber ??
          (data.Prefix ? `${data.Prefix}${data.TicketNumber}` : data.TicketNumber);

        if (full) setNowServing(full);

        setPulseAnimation(true);
        setTimeout(() => setPulseAnimation(false), 600);
        toast.success("Ticket recalled");
        return;
      }

      toast.error(data?.message || "Failed to recall ticket");
    } catch (err) {
      console.error("Failed to call again:", err);
      toast.error("Network error - please try again");
    }
  }, [queueId, times, userid, counterid, markAsMissed]);

  const handleTransfer = useCallback(async () => {
    if (!transferServiceId) {
      toast.error("Please select a service");
      return;
    }

    const match = nowServing.match(/^([A-Za-z]+)(\d+)$/);
    if (!match) {
      toast.error("Invalid ticket format");
      return;
    }

    const [, prefix, ticketNumber] = match;

    try {
      const res = await fetch(`/api/queue/transfer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prefix,
          ticketNumber,
          targetServiceID: Number(transferServiceId),
        }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        toast.error(data?.message || "Transfer failed");
        return;
      }

      if (data?.status === "success") {
        toast.success("Ticket transferred successfully");
        setShowTransferModal(false);
        setTransferServiceId("");
        setNowServing("");
        setQueueId(null);
        setTimes(3);
        return;
      }

      toast.error(data?.message || "Transfer failed");
    } catch (err) {
      console.error("Failed to transfer:", err);
      toast.error("Error transferring ticket");
    }
  }, [nowServing, transferServiceId]);

  const handleSearchTicket = useCallback(async () => {
    const trimmed = searchTicketInput.trim().toUpperCase();
    if (!trimmed) {
      toast.error("Enter a ticket number (e.g., PAY024)");
      return;
    }

    setSearchLoading(true);
    setSearchedTicket(null);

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

      setSearchedTicket({
        QueueID: data.ticket.QueueID,
        TicketNumber: data.ticket.TicketNumber,
        ServiceName: data.ticket.ServiceName,
        DepartmentName: data.ticket.DepartmentName,
        ServiceID: data.ticket.ServiceID,
      });

      toast.success("Ticket found");
    } catch (err) {
      console.error("Failed to search ticket:", err);
      toast.error("Error searching ticket");
    } finally {
      setSearchLoading(false);
    }
  }, [searchTicketInput]);

  const handleTransferSearchedTicket = useCallback(async () => {
    if (!searchedTicket) {
      toast.error("No ticket selected");
      return;
    }
    if (!transferServiceId) {
      toast.error("Please select a target service");
      return;
    }

    const match = searchedTicket.TicketNumber.match(/^([A-Za-z]+)(\d+)$/);
    if (!match) {
      toast.error("Invalid ticket format");
      return;
    }

    const [, prefix, ticketNumber] = match;

    try {
      const res = await fetch(`/api/queue/transfer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prefix,
          ticketNumber,
          targetServiceID: Number(transferServiceId),
        }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        toast.error(data?.message || "Transfer failed");
        return;
      }

      if (data?.status === "success") {
        toast.success("Ticket transferred successfully");
        setSearchedTicket(null);
        setTransferServiceId("");
        setSearchTicketInput("");
        return;
      }

      toast.error(data?.message || "Transfer failed");
    } catch (err) {
      console.error("Failed to transfer searched ticket:", err);
      toast.error("Error transferring ticket");
    }
  }, [searchedTicket, transferServiceId]);

  return (
    <div
      className="
        min-h-screen 
        bg-gradient-to-br from-slate-50 via-slate-100 to-slate-50 
        text-slate-900
        dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 
        dark:text-white
        p-2 sm:p-4 lg:p-6
      "
    >
      <Toaster position="top-center" />

      <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6">
        {/* Enhanced Header with Status Bar */}
        <div
          className="
            bg-gradient-to-r 
            from-white via-slate-100 to-transparent
            border border-slate-200
            dark:from-slate-800/90 dark:via-slate-800/50 dark:to-transparent 
            dark:border-slate-700/50
            backdrop-blur-xl rounded-xl sm:rounded-2xl p-4 sm:p-6 shadow-2xl
          "
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <div className="h-2 w-2 sm:h-3 sm:w-3 bg-emerald-500 rounded-full animate-pulse shadow-lg shadow-emerald-500/50" />
                <span className="text-xs font-semibold text-emerald-500 dark:text-emerald-400 uppercase tracking-wider">
                  Active Session
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 dark:text-white mb-2 tracking-tight">
                {counterName}
              </h1>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Session Time:{" "}
                <span className="font-mono font-semibold text-slate-900 dark:text-white">
                  {formatTime(sessionTime)}
                </span>
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:gap-4">
              {/* Queue */}
              <div
                className="
                  group bg-gradient-to-br 
                  from-blue-100/70 to-blue-200/40 
                  dark:from-blue-600/20 dark:to-blue-800/20
                  backdrop-blur-sm 
                  border border-blue-300 dark:border-blue-500/30 
                  rounded-xl sm:rounded-2xl p-3 sm:p-5 
                  min-w-[90px] sm:min-w-[140px] text-center 
                  hover:scale-105 transition-all duration-300 
                  hover:shadow-2xl hover:shadow-blue-500/20
                "
              >
                <div className="flex items-center justify-center gap-2 mb-2 sm:mb-3">
                  <div
                    className="
                      p-1 sm:p-2 
                      bg-blue-200/70 dark:bg-blue-500/20 
                      rounded-lg group-hover:bg-blue-300/80 dark:group-hover:bg-blue-500/30 
                      transition-colors
                    "
                  >
                    <ClipboardList className="w-4 h-4 sm:w-5 sm:h-5 text-blue-700 dark:text-blue-400" />
                  </div>
                </div>
                <p className="text-[10px] sm:text-xs font-bold text-blue-700 dark:text-blue-300 uppercase tracking-widest mb-1 sm:mb-2">
                  Queue
                </p>
                <div className="relative">
                  <p className="text-3xl sm:text-4xl lg:text-5xl font-black text-blue-700 dark:text-blue-400 tabular-nums">
                    {totalQueue}
                  </p>
                  <div className="absolute inset-0 bg-blue-300/40 dark:bg-blue-400/20 blur-2xl -z-10" />
                </div>
              </div>

              {/* Served */}
              <div
                className="
                  group bg-gradient-to-br 
                  from-emerald-100/70 to-emerald-200/40 
                  dark:from-emerald-600/20 dark:to-emerald-800/20
                  backdrop-blur-sm 
                  border border-emerald-300 dark:border-emerald-500/30 
                  rounded-xl sm:rounded-2xl p-3 sm:p-5 
                  min-w-[90px] sm:min-w-[140px] text-center 
                  hover:scale-105 transition-all duration-300 
                  hover:shadow-2xl hover:shadow-emerald-500/20
                "
              >
                <div className="flex items-center justify-center gap-2 mb-2 sm:mb-3">
                  <div
                    className="
                      p-1 sm:p-2 
                      bg-emerald-200/70 dark:bg-emerald-500/20 
                      rounded-lg group-hover:bg-emerald-300/80 dark:group-hover:bg-emerald-500/30 
                      transition-colors
                    "
                  >
                    <Users className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-700 dark:text-emerald-400" />
                  </div>
                </div>
                <p className="text-[10px] sm:text-xs font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-widest mb-1 sm:mb-2">
                  Served
                </p>
                <div className="relative">
                  <p className="text-3xl sm:text-4xl lg:text-5xl font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {served}
                  </p>
                  <div className="absolute inset-0 bg-emerald-300/40 dark:bg-emerald-400/20 blur-2xl -z-10" />
                </div>
              </div>

              {/* Avg Time */}
              <div
                className="
                  group bg-gradient-to-br 
                  from-purple-100/70 to-purple-200/40 
                  dark:from-purple-600/20 dark:to-purple-800/20
                  backdrop-blur-sm 
                  border border-purple-300 dark:border-purple-500/30 
                  rounded-xl sm:rounded-2xl p-3 sm:p-5 
                  min-w-[90px] sm:min-w-[140px] text-center 
                  hover:scale-105 transition-all duration-300 
                  hover:shadow-2xl hover:shadow-purple-500/20
                "
              >
                <div className="flex items-center justify-center gap-2 mb-2 sm:mb-3">
                  <div
                    className="
                      p-1 sm:p-2 
                      bg-purple-200/70 dark:bg-purple-500/20 
                      rounded-lg group-hover:bg-purple-300/80 dark:group-hover:bg-purple-500/30 
                      transition-colors
                    "
                  >
                    <Activity className="w-4 h-4 sm:w-5 sm:h-5 text-purple-700 dark:text-purple-400" />
                  </div>
                </div>
                <p className="text-[10px] sm:text-xs font-bold text-purple-700 dark:text-purple-300 uppercase tracking-widest mb-1 sm:mb-2">
                  Avg. Time
                </p>
                <div className="relative">
                  <p className="text-xl sm:text-2xl lg:text-3xl font-black text-purple-700 dark:text-purple-400">
                    {avgTime}
                    <span className="text-base sm:text-xl">m</span>
                  </p>
                  <div className="absolute inset-0 bg-purple-300/40 dark:bg-purple-400/20 blur-2xl -z-10" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Enhanced Service Selector */}
        {assignedServices.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-400 uppercase tracking-widest">
                Available Services
              </h2>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Bell className="w-3 h-3" />
                <span className="hidden sm:inline">Auto-refresh enabled</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 sm:gap-3">
              {assignedServices.map((service: any) => (
                <button
                  key={service.id}
                  onClick={() => setSelectedService(service.id.toString())}
                  className={`group relative overflow-hidden px-4 sm:px-8 py-3 sm:py-4 rounded-xl font-bold text-sm sm:text-base transition-all duration-300 ${
                    selectedService === service.id.toString()
                      ? "bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-2xl shadow-blue-500/50 scale-105"
                      : "bg-slate-100 dark:bg-slate-800/50 border-2 border-slate-200 dark:border-slate-700 hover:border-blue-400/70 dark:hover:border-blue-500/50 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-300"
                  }`}
                >
                  <div className="relative z-10 flex items-center gap-2 sm:gap-3">
                    <span className="text-xs sm:text-base">{service.name}</span>
                    <span
                      className={`px-2 sm:px-3 py-0.5 sm:py-1 rounded-full text-xs sm:text-sm font-black tabular-nums ${
                        selectedService === service.id.toString()
                          ? "bg-white/20 text-white"
                          : "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400"
                      }`}
                    >
                      {service.queueCount}
                    </span>
                  </div>
                  {selectedService === service.id.toString() && (
                    <div className="absolute inset-0 bg-gradient-to-r from-blue-400/0 via-blue-400/10 to-blue-400/0 animate-pulse" />
                  )}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Dramatically Enhanced Now Serving Display */}
        <div className="relative group">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-200/40 via-purple-200/40 to-blue-200/40 dark:from-blue-600/20 dark:via-purple-600/20 dark:to-blue-600/20 rounded-2xl sm:rounded-3xl blur-2xl group-hover:blur-3xl transition-all duration-500" />
          <div className="relative bg-gradient-to-br from-white/90 via-slate-100/80 to-slate-50/90 dark:from-slate-800/90 dark:via-slate-800/80 dark:to-slate-900/90 backdrop-blur-xl border-2 border-slate-200 dark:border-slate-700/50 rounded-2xl sm:rounded-3xl p-6 sm:p-12 text-center shadow-2xl overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-400 via-purple-400 to-blue-400 dark:from-blue-500 dark:via-purple-500 dark:to-blue-500 animate-pulse" />

            <div className="flex items-center justify-center gap-2 sm:gap-3 mb-4 sm:mb-6">
              <div className="h-1.5 w-1.5 sm:h-2 sm:w-2 bg-emerald-500 rounded-full animate-pulse" />
              <p className="text-base sm:text-xl font-bold text-slate-600 dark:text-slate-400 uppercase tracking-[0.2em] sm:tracking-[0.3em]">
                Now Serving
              </p>
              <div className="h-1.5 w-1.5 sm:h-2 sm:w-2 bg-emerald-500 rounded-full animate-pulse" />
            </div>

            <div
              className={`relative mb-6 sm:mb-8 transition-all duration-500 ${
                pulseAnimation ? "scale-110" : "scale-100"
              }`}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-blue-300/40 via-purple-300/40 to-blue-300/40 dark:from-blue-500/20 dark:via-purple-500/20 dark:to-blue-500/20 rounded-2xl sm:rounded-3xl blur-3xl animate-pulse" />
              <div className="relative bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 border-2 sm:border-4 border-blue-300 dark:border-blue-500/30 rounded-2xl sm:rounded-3xl p-6 sm:p-10 shadow-inner">
                <p className="text-4xl sm:text-6xl lg:text-8xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-500 via-purple-500 to-blue-500 dark:from-blue-400 dark:via-purple-400 dark:to-blue-400 tracking-wider font-mono animate-pulse break-all">
                  {nowServing || "---"}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-center gap-4">
              <div className="flex items-center gap-2 px-3 sm:px-5 py-2 sm:py-2.5 bg-slate-100/80 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-full">
                <Bell className="w-3 h-3 sm:w-4 sm:h-4 text-yellow-500 dark:text-yellow-400 animate-pulse" />
                <span className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300">
                  Calls Remaining:
                </span>
                <span className="text-base sm:text-lg font-black text-yellow-600 dark:text-yellow-400 tabular-nums">
                  {times}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Enhanced Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <button
            onClick={handleCallNext}
            className="group relative overflow-hidden px-6 sm:px-8 py-5 sm:py-7 bg-gradient-to-br from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white rounded-xl sm:rounded-2xl shadow-2xl shadow-emerald-500/30 hover:shadow-emerald-500/50 hover:scale-105 transition-all duration-300 font-black text-lg sm:text-xl"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
            <div className="relative flex items-center justify-center gap-2 sm:gap-3">
              <Phone className="w-5 h-5 sm:w-7 sm:h-7 group-hover:rotate-12 transition-transform duration-300" />
              <span>Call Next</span>
            </div>
          </button>

          <button
            onClick={handleCallAgain}
            disabled={!queueId}
            className="group relative overflow-hidden px-6 sm:px-8 py-5 sm:py-7 bg-gradient-to-br from-blue-600 to-blue-700 hover:from-blue-500 hover:to-blue-600 text-white rounded-xl sm:rounded-2xl shadow-2xl shadow-blue-500/30 hover:shadow-blue-500/50 hover:scale-105 transition-all duration-300 font-black text-lg sm:text-xl disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
            <div className="relative flex items-center justify-center gap-2 sm:gap-3">
              <PhoneForwarded className="w-5 h-5 sm:w-7 sm:h-7 group-hover:rotate-12 transition-transform duration-300" />
              <span>Call Again</span>
            </div>
          </button>

          <button
            onClick={() => setShowTransferModal(true)}
            disabled={!nowServing}
            className="group relative overflow-hidden px-6 sm:px-8 py-5 sm:py-7 bg-gradient-to-br from-orange-600 to-orange-700 hover:from-orange-500 hover:to-orange-600 text-white rounded-xl sm:rounded-2xl shadow-2xl shadow-orange-500/30 hover:shadow-orange-500/50 hover:scale-105 transition-all duration-300 font-black text-lg sm:text-xl disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
            <div className="relative flex items-center justify-center gap-2 sm:gap-3">
              <ArrowRight className="w-5 h-5 sm:w-7 sm:h-7 group-hover:translate-x-2 transition-transform duration-300" />
              <span>Transfer</span>
            </div>
          </button>
        </div>

        {/* Enhanced Search Section */}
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
                value={searchTicketInput}
                onChange={(e) => setSearchTicketInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearchTicket()}
                placeholder="Enter ticket number (e.g., PAY024)"
                className="
                  w-full pl-10 sm:pl-12 pr-4 py-3 sm:py-4 
                  bg-white border border-slate-300 
                  text-slate-900 placeholder:text-slate-400
                  dark:bg-slate-900/50 dark:border-slate-700 
                  dark:text-white dark:placeholder:text-slate-500
                  focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 
                  transition-all text-sm sm:text-base
                "
              />
            </div>
            <button
              onClick={handleSearchTicket}
              disabled={searchLoading}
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
              {searchLoading ? "Searching..." : "Search"}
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

                <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
                  <select
                    value={transferServiceId}
                    onChange={(e) => setTransferServiceId(e.target.value)}
                    className="
                      flex-1 px-3 sm:px-4 py-2.5 sm:py-3 
                      rounded-lg 
                      bg-white border-2 border-slate-300 
                      text-slate-900
                      dark:bg-slate-900 dark:border-slate-700 dark:text-white
                      focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 
                      text-sm sm:text-base
                    "
                  >
                    <option value="">Select target service...</option>
                    {services.map((service: any) => (
                      <option key={service.ServiceID} value={service.ServiceID}>
                        {service.Name}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={handleTransferSearchedTicket}
                    disabled={!transferServiceId}
                    className="
                      px-6 sm:px-8 py-2.5 sm:py-3 
                      bg-orange-600 hover:bg-orange-500 
                      text-white rounded-lg font-bold 
                      transition-all hover:scale-105 
                      shadow-lg shadow-orange-500/30 
                      flex items-center justify-center gap-2 
                      disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 
                      text-sm sm:text-base
                    "
                  >
                    <ArrowRight className="w-4 h-4" />
                    Transfer Ticket
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Transfer Modal for currently serving ticket */}
      {showTransferModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div
            className="
              bg-white dark:bg-slate-800 
              border-2 border-slate-200 dark:border-slate-700 
              rounded-2xl p-6 sm:p-8 max-w-md w-full shadow-2xl
            "
          >
            <h2 className="text-2xl sm:text-3xl font-bold mb-2 text-slate-900 dark:text-white">
              Transfer Ticket
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mb-6">
              Moving ticket{" "}
              <span className="font-bold text-blue-700 dark:text-blue-400 text-lg sm:text-xl">
                {nowServing}
              </span>{" "}
              to another service
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2 text-slate-800 dark:text-slate-300">
                  Select Target Service
                </label>
                <select
                  value={transferServiceId}
                  onChange={(e) => setTransferServiceId(e.target.value)}
                  className="
                    w-full px-4 py-3 rounded-lg 
                    border-2 border-slate-300 bg-white text-slate-900 
                    dark:border-slate-700 dark:bg-slate-900 dark:text-white
                    focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 
                    text-sm sm:text-base
                  "
                >
                  <option value="">Choose a service...</option>
                  {services.map((service: any) => (
                    <option key={service.ServiceID} value={service.ServiceID}>
                      {service.Name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-4">
                <button
                  onClick={() => {
                    setShowTransferModal(false);
                    setTransferServiceId("");
                  }}
                  className="
                    flex-1 px-6 py-3 
                    border-2 border-slate-300 dark:border-slate-700 
                    rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 
                    transition-colors font-medium 
                    text-slate-900 dark:text-white 
                    text-sm sm:text-base
                  "
                >
                  Cancel
                </button>
                <button
                  onClick={handleTransfer}
                  disabled={!transferServiceId}
                  className="
                    flex-1 px-6 py-3 
                    bg-blue-600 hover:bg-blue-500 
                    text-white rounded-lg 
                    transition-colors font-bold 
                    disabled:opacity-50 disabled:cursor-not-allowed 
                    text-sm sm:text-base
                  "
                >
                  Confirm Transfer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CallWindowPage() {
  return (
    <Suspense
      fallback={
        <div
          className="
            min-h-screen 
            bg-gradient-to-br from-slate-50 via-slate-100 to-slate-50 
            dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 
            flex items-center justify-center
          "
        >
          <div className="text-slate-900 dark:text-white text-xl">Loading...</div>
        </div>
      }
    >
      <CallWindowContent />
    </Suspense>
  );
}
