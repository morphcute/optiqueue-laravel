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

  const [nowServing, setNowServing] = useState("");
  const [queueId, setQueueId] = useState<number | null>(null);
  const [times, setTimes] = useState(3);

  const [services, setServices] = useState<any[]>([]);
  const [assignedServices, setAssignedServices] = useState<any[]>([]);
  const [selectedService, setSelectedService] =
    useState<string | null>(serviceid);

  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferServiceId, setTransferServiceId] = useState("");

  const [searchTicketInput, setSearchTicketInput] = useState("");
  const [searchedTicket, setSearchedTicket] =
    useState<SearchedTicket | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);

  const ids = useMemo(
    () => ({
      usersID: userid ? Number(userid) : 0,
      counterID: counterid ? Number(counterid) : 0,
    }),
    [userid, counterid],
  );

  const hasRequiredIds = ids.usersID > 0 && ids.counterID > 0;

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
          { cache: "no-store" },
        );
        const data = await res.json();

        if (data.status === "success") {
          setAssignedServices(data.data || []);

          // preserve manual selection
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
          { cache: "no-store" },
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
        toast.error(
          data?.message || `Error calling ticket (${res.status})`,
        );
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
          (data.Prefix
            ? `${data.Prefix}${data.TicketNumber}`
            : data.TicketNumber);

        setNowServing(full || "N/A");
        setTimes(3);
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
        toast.error(
          data?.message || `Error recalling ticket (${res.status})`,
        );
        return;
      }

      if (data?.status === "success") {
        setTimes((t) => t - 1);

        const full =
          data.FullTicketNumber ??
          (data.Prefix
            ? `${data.Prefix}${data.TicketNumber}`
            : data.TicketNumber);

        if (full) setNowServing(full);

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
        `/api/queue/search-ticket?ticket=${encodeURIComponent(
          trimmed,
        )}`,
        {
          cache: "no-store",
        },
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

    const match = searchedTicket.TicketNumber.match(
      /^([A-Za-z]+)(\d+)$/,
    );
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
        return;
      }

      toast.error(data?.message || "Transfer failed");
    } catch (err) {
      console.error("Failed to transfer searched ticket:", err);
      toast.error("Error transferring ticket");
    }
  }, [searchedTicket, transferServiceId]);

  return (
    <div className="w-full">
      <Toaster position="top-center" />

      <div className="mx-auto w-full max-w-7xl px-2 sm:px-4 lg:px-6 space-y-4 sm:space-y-6">
        {/* Header Section */}
        <div className="bg-gradient-to-r from-primary/10 via-primary/5 to-transparent border border-border rounded-xl p-4 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl sm:text-4xl font-bold text-foreground">
                {counterName}
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                {serviceName}
              </p>
            </div>

            <div className="flex gap-3 sm:gap-4">
              <div className="bg-card border border-border rounded-xl p-4 sm:p-5 min-w-[120px] sm:min-w-[160px] text-center shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <ClipboardList className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
                  <p className="text-[10px] sm:text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    Total Queue
                  </p>
                </div>
                <p className="text-3xl sm:text-5xl font-bold text-primary">
                  {totalQueue}
                </p>
              </div>

              <div className="bg-card border border-border rounded-xl p-4 sm:p-5 min-w-[120px] sm:min-w-[160px] text-center shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <Users className="w-4 h-4 sm:w-5 sm:h-5 text-green-500" />
                  <p className="text-[10px] sm:text-xs font-medium text-muted-foreground uppercase tracking-wide">
                    Served
                  </p>
                </div>
                <p className="text-3xl sm:text-5xl font-bold text-green-500">
                  {served}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Service Labels */}
        {assignedServices.length > 0 && (
          <div>
            <h2 className="text-xs sm:text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-2 sm:mb-3">
              Available Services
            </h2>
            <div className="flex flex-wrap gap-2 sm:gap-3">
              {assignedServices.map((service: any) => (
                <button
                  key={service.id}
                  onClick={() => setSelectedService(service.id.toString())}
                  type="button"
                  className={`group relative px-4 sm:px-8 py-2.5 sm:py-4 rounded-xl text-sm sm:text-base font-semibold transition-all duration-200 ${
                    selectedService === service.id.toString()
                      ? "bg-primary text-primary-foreground shadow-lg scale-105"
                      : "bg-card border-2 border-border hover:border-primary/50 hover:shadow-md"
                  }`}
                >
                  <div className="flex items-center gap-2 sm:gap-3">
                    <span>{service.name}</span>
                    <span
                      className={`px-2 sm:px-3 py-0.5 sm:py-1 rounded-full text-xs sm:text-sm font-bold ${
                        selectedService === service.id.toString()
                          ? "bg-primary-foreground/20"
                          : "bg-primary/10 text-primary"
                      }`}
                    >
                      {service.queueCount}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Search Ticket (Today) */}
        <div className="bg-card border border-border rounded-xl p-4 sm:p-6 flex flex-col gap-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-base sm:text-lg font-semibold">
              Search Ticket (Today)
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Find any ticket issued today and transfer it if staff forgot.
            </p>
          </div>

          <div className="flex flex-col md:flex-row gap-3 md:gap-4 items-stretch md:items-center">
            <div className="flex-1 flex items-center gap-2">
              <Search className="w-5 h-5 text-muted-foreground" />
              <input
                type="text"
                value={searchTicketInput}
                onChange={(e) => setSearchTicketInput(e.target.value)}
                placeholder="Enter ticket number (e.g., PAY024)"
                className="flex-1 px-3 py-2 rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-primary/30 text-sm"
              />
            </div>
            <button
              onClick={handleSearchTicket}
              disabled={searchLoading}
              type="button"
              className="w-full md:w-auto px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg bg-primary text-primary-foreground text-sm sm:text-base font-semibold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Search className="w-4 h-4" />
              {searchLoading ? "Searching..." : "Search"}
            </button>
          </div>

          {searchedTicket && (
            <div className="mt-2 sm:mt-4 rounded-lg border border-border bg-muted/40 p-3 sm:p-4 flex flex-col gap-3">
              <div className="flex flex-wrap justify-between items-center gap-3">
                <div>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    Ticket
                  </p>
                  <p className="text-xl sm:text-2xl font-bold">
                    {searchedTicket.TicketNumber}
                  </p>
                </div>
                <div>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    Service
                  </p>
                  <p className="font-semibold text-sm sm:text-base">
                    {searchedTicket.ServiceName}
                  </p>
                </div>
                <div>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    Department
                  </p>
                  <p className="font-semibold text-sm sm:text-base">
                    {searchedTicket.DepartmentName}
                  </p>
                </div>
              </div>

              <div className="flex flex-col md:flex-row gap-2 md:gap-3 items-stretch md:items-center mt-1 sm:mt-2">
                <select
                  value={transferServiceId}
                  onChange={(e) => setTransferServiceId(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-primary/30 text-sm"
                >
                  <option value="">Select target service...</option>
                  {services.map((service: any) => (
                    <option
                      key={service.ServiceID}
                      value={service.ServiceID}
                    >
                      {service.Name}
                    </option>
                  ))}
                </select>
                <button
                  onClick={handleTransferSearchedTicket}
                  disabled={!transferServiceId}
                  type="button"
                  className="w-full md:w-auto px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg bg-orange-600 text-white text-sm sm:text-base font-semibold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <ArrowRight className="w-4 h-4" />
                  Transfer Ticket
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Now Serving Display */}
        <div className="bg-gradient-to-br from-card via-card to-primary/5 border-2 border-border rounded-2xl p-6 sm:p-10 lg:p-12 text-center shadow-xl">
          <p className="text-sm sm:text-xl font-medium text-muted-foreground mb-3 sm:mb-4 uppercase tracking-[0.25em]">
            Now Serving
          </p>
          <div className="bg-background/50 backdrop-blur-sm border-2 border-primary/20 rounded-2xl p-6 sm:p-8 mb-4 sm:mb-6">
            <p className="text-4xl sm:text-6xl lg:text-8xl font-black text-primary mb-1 sm:mb-2 tracking-wider font-mono break-words">
              {nowServing || "---"}
            </p>
          </div>
          <div className="inline-flex flex-wrap items-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 bg-muted/50 rounded-full text-xs sm:text-sm">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <p className="font-medium text-muted-foreground">
              Remaining Calls:{" "}
              <span className="font-bold text-foreground">
                {times} TIME(S)
              </span>
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <button
            onClick={handleCallNext}
            type="button"
            className="group w-full px-4 sm:px-8 py-3 sm:py-6 bg-gradient-to-br from-primary to-primary/80 text-primary-foreground rounded-xl hover:shadow-xl hover:scale-[1.02] sm:hover:scale-105 transition-all duration-200 font-bold text-base sm:text-xl flex items-center justify-center gap-2 sm:gap-3"
          >
            <Phone className="w-5 h-5 sm:w-6 sm:h-6 group-hover:rotate-12 transition-transform" />
            Call Next
          </button>

          <button
            onClick={handleCallAgain}
            disabled={!queueId}
            type="button"
            className="group w-full px-4 sm:px-8 py-3 sm:py-6 bg-gradient-to-br from-blue-600 to-blue-500 text-white rounded-xl hover:shadow-xl hover:scale-[1.02] sm:hover:scale-105 transition-all duration-200 font-bold text-base sm:text-xl flex items-center justify-center gap-2 sm:gap-3 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
          >
            <PhoneForwarded className="w-5 h-5 sm:w-6 sm:h-6 group-hover:rotate-12 transition-transform" />
            Call Again
          </button>

          <button
            onClick={() => setShowTransferModal(true)}
            disabled={!nowServing}
            type="button"
            className="group w-full px-4 sm:px-8 py-3 sm:py-6 bg-gradient-to-br from-orange-600 to-orange-500 text-white rounded-xl hover:shadow-xl hover:scale-[1.02] sm:hover:scale-105 transition-all duration-200 font-bold text-base sm:text-xl flex items-center justify-center gap-2 sm:gap-3 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
          >
            <ArrowRight className="w-5 h-5 sm:w-6 sm:h-6 group-hover:translate-x-1 transition-transform" />
            Transfer
          </button>
        </div>
      </div>

      {/* Transfer Modal for currently serving ticket */}
      {showTransferModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in duration-200 px-3">
          <div className="bg-card border-2 border-border rounded-2xl p-5 sm:p-8 max-w-md w-full shadow-2xl animate-in zoom-in-95 duration-200">
            <h2 className="text-2xl sm:text-3xl font-bold mb-2">
              Transfer Ticket
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground mb-4 sm:mb-6">
              Moving ticket{" "}
              <span className="font-bold text-primary text-lg sm:text-xl">
                {nowServing}
              </span>{" "}
              to another service
            </p>

            <div className="space-y-3 sm:space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Select Target Service
                </label>
                <select
                  value={transferServiceId}
                  onChange={(e) => setTransferServiceId(e.target.value)}
                  className="w-full px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg border-2 border-input bg-background focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm"
                >
                  <option value="">Choose a service...</option>
                  {services.map((service: any) => (
                    <option
                      key={service.ServiceID}
                      value={service.ServiceID}
                    >
                      {service.Name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 pt-2 sm:pt-4">
                <button
                  onClick={() => setShowTransferModal(false)}
                  type="button"
                  className="flex-1 px-4 sm:px-6 py-2.5 sm:py-3 border-2 border-input rounded-lg hover:bg-accent transition-colors font-medium text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={handleTransfer}
                  disabled={!transferServiceId}
                  type="button"
                  className="flex-1 px-4 sm:px-6 py-2.5 sm:py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-bold text-sm disabled:opacity-50 disabled:cursor-not-allowed"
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
    <Suspense fallback={<div>Loading...</div>}>
      <CallWindowContent />
    </Suspense>
  );
}
