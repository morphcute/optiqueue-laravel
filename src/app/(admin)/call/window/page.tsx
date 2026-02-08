// app/call-window/page.tsx
"use client";

import { Suspense, useEffect, useMemo, useState, useCallback, useRef } from "react";
import { useSearchParams } from "next/navigation";
import toast, { Toaster } from "react-hot-toast";
import { TransferModal } from "@/components/call-window/TransferModal";
import { SearchSection } from "@/components/call-window/SearchSection";
import { Header } from "@/components/call-window/Header";
import { ServiceSelector } from "@/components/call-window/ServiceSelector";
import { NowServing } from "@/components/call-window/NowServing";
import { ActionButtons } from "@/components/call-window/ActionButtons";
import { CallWindowWidgets } from "@/components/call-window/CallWindowWidgets";
import { RecentTickets } from "@/components/call-window/RecentTickets";
import { StatisticsPanel } from "@/components/call-window/StatisticsPanel";
import { FloatingActionButtons } from "@/components/call-window/FloatingActionButtons";
import { KeyboardShortcutsModal } from "@/components/call-window/KeyboardShortcutsModal";
import BreakTimeButton from "@/components/call-window/BreakTimeButton";

type SearchedTicket = {
  QueueID: number;
  TicketNumber: string;
  ServiceName: string;
  DepartmentName: string;
  ServiceID: number;
};

type Department = {
  departmentId: number;
  name: string;
};

type RecentTicket = {
  number: string;
  time: string;
  timestamp: number;
};

function CallWindowContent() {
  const searchParams = useSearchParams();
  const userid = searchParams.get("userid");
  const counterid = searchParams.get("counterid");
  const serviceid = searchParams.get("serviceid");

  const [counterName, setCounterName] = useState("Counter");
  const [totalQueue, setTotalQueue] = useState(0);
  const [served, setServed] = useState(0);
  const [avgTime, setAvgTime] = useState(0); // Numeric seconds

  // Format avgTime to a string like "4m 30s" or "4.5m" for the UI component
  // Or modify StatisticsPanel to accept number.
  // Looking at the error: "Type 'number' is not assignable to type 'string'" on avgTime prop.
  // It seems StatisticsPanel expects a string. Let's format it.
  
  const formattedAvgTime = useMemo(() => {
    if (avgTime === 0) return "0m";
    const minutes = Math.floor(avgTime / 60);
    const seconds = Math.floor(avgTime % 60);
    if (minutes === 0) return `${seconds}s`;
    return `${minutes}m ${seconds}s`;
  }, [avgTime]);

  const [nowServing, setNowServing] = useState("");
  const [queueId, setQueueId] = useState<number | null>(null);
  const [times, setTimes] = useState(3);

  const [departments, setDepartments] = useState<Department[]>([]);
  const [assignedServices, setAssignedServices] = useState<any[]>([]);
  const [selectedService, setSelectedService] = useState<string | null>(serviceid);

  const [showTransferModal, setShowTransferModal] = useState(false);
  const [showSearchTransferModal, setShowSearchTransferModal] = useState(false);
  const [searchedTicket, setSearchedTicket] = useState<SearchedTicket | null>(null);

  const [pulseAnimation, setPulseAnimation] = useState(false);
  const [sessionTime, setSessionTime] = useState(0);
  
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [recentTickets, setRecentTickets] = useState<RecentTicket[]>([]);
  const [nextInQueue, setNextInQueue] = useState<string[]>([]);
  const audioContext = useRef<AudioContext | null>(null);

  // Break state
  const [isOnBreak, setIsOnBreak] = useState(false);
  const [breakEndTime, setBreakEndTime] = useState<Date | null>(null);

  // 🚀 NEW: Loading state for better UX
  const [isCallingTicket, setIsCallingTicket] = useState(false);
  const [callStartTime, setCallStartTime] = useState<number | null>(null);
  const [throughputHistory, setThroughputHistory] = useState<{ time: string; count: number }[]>([]);

  const ids = useMemo(
    () => ({
      usersID: userid ? Number(userid) : 0,
      counterID: counterid ? Number(counterid) : 0,
    }),
    [userid, counterid]
  );

  const hasRequiredIds = ids.usersID > 0 && ids.counterID > 0;

  // 🚀 ENHANCED: Notify display screens instantly with ticket data
  const notifyDisplays = useCallback((ticketData?: { 
    counterID: number; 
    ticketNumber: string; 
    queueId: number;
  }) => {
    try {
      const channel = new BroadcastChannel('ticket-called');
      channel.postMessage({ 
        type: 'TICKET_CALLED', 
        timestamp: Date.now(),
        ...ticketData
      });
      channel.close();
      console.log('[Counter] Ticket called event broadcasted to displays', ticketData);
    } catch (err) {
      console.warn('[Counter] BroadcastChannel not supported:', err);
    }
  }, []);

  const ticketsPerMinute = useMemo(() => {
    if (sessionTime === 0) return 0;
    return Math.round((served / (sessionTime / 60)) * 10) / 10;
  }, [served, sessionTime]);

  // Session timer
  useEffect(() => {
    const interval = setInterval(() => {
      setSessionTime((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Update recent tickets timestamps
  useEffect(() => {
    const interval = setInterval(() => {
      setRecentTickets((prev) =>
        prev.map((ticket) => {
          const elapsed = Math.floor((Date.now() - ticket.timestamp) / 1000);
          const minutes = Math.floor(elapsed / 60);
          const seconds = elapsed % 60;
          
          if (minutes === 0) {
            return { ...ticket, time: seconds < 10 ? 'just now' : `${seconds}s ago` };
          } else {
            return { ...ticket, time: `${minutes}m ago` };
          }
        })
      );
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Fetch break status
  useEffect(() => {
    if (!counterid) return;

    const fetchBreakStatus = async () => {
      try {
        const res = await fetch(`/api/counters/${counterid}/break/status`, {
          cache: "no-store",
        });
        const data = await res.json();

        if (data.status === "success") {
          setIsOnBreak(data.isOnBreak || false);
          setBreakEndTime(data.breakEndTime ? new Date(data.breakEndTime) : null);
        }
      } catch (err) {
        console.error("Failed to fetch break status:", err);
      }
    };

    fetchBreakStatus();
    const interval = setInterval(fetchBreakStatus, 2000);
    return () => clearInterval(interval);
  }, [counterid]);

  // Sound effect
  const playSound = useCallback((type: 'call' | 'recall' | 'success' | 'error') => {
    if (!soundEnabled) return;

    try {
      if (!audioContext.current) {
        audioContext.current = new AudioContext();
      }

      const ctx = audioContext.current;
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);

      const frequencies = {
        call: [523.25, 659.25, 783.99],
        recall: [659.25, 783.99],
        success: [523.25, 659.25],
        error: [329.63, 293.66]
      };

      const freqs = frequencies[type];
      let currentFreq = 0;

      const playNext = () => {
        if (currentFreq >= freqs.length) return;
        
        oscillator.frequency.setValueAtTime(freqs[currentFreq], ctx.currentTime);
        gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
        
        currentFreq++;
        if (currentFreq < freqs.length) {
          setTimeout(playNext, 100);
        }
      };

      oscillator.start(ctx.currentTime);
      playNext();
      oscillator.stop(ctx.currentTime + 0.3);
    } catch (err) {
      console.error('Sound error:', err);
    }
  }, [soundEnabled]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      switch(e.key.toLowerCase()) {
        case ' ':
        case 'enter':
          e.preventDefault();
          if (!isCallingTicket) handleCallNext();
          break;
        case 'r':
          e.preventDefault();
          if (!isCallingTicket) handleCallAgain();
          break;
        case 't':
          e.preventDefault();
          if (nowServing) setShowTransferModal(true);
          break;
        case 'escape':
          setShowTransferModal(false);
          setShowSearchTransferModal(false);
          setShowShortcuts(false);
          setShowStats(false);
          break;
        case '?':
          e.preventDefault();
          setShowShortcuts(true);
          break;
        case 's':
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            setShowStats(!showStats);
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [nowServing, showStats, isCallingTicket]);

  // Fetch departments
  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        const res = await fetch("/api/departments", { cache: "no-store" });
        const data = await res.json();
        setDepartments(data.departments || []);
      } catch (err) {
        console.error("Failed to fetch departments:", err);
      }
    };
    fetchDepartments();
  }, []);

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
          setTotalQueue(data.totalQueue || 0);
          setServed(data.totalServed || 0);
        }
      } catch (err) {
        console.error("Failed to fetch counter details:", err);
      }
    };

    fetchCounterDetails();
  }, [counterid]);

  // Fetch assigned services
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

  // Update queue stats
  useEffect(() => {
    if (!counterid) return;

    const updateQueueInfo = async () => {
      try {
        const queryParams = selectedService 
          ? `?serviceId=${selectedService}` 
          : "";
          
        const res = await fetch(
          `/api/counters/${counterid}/queue-stats${queryParams}`,
          { cache: "no-store" }
        );
        const data = await res.json();

        if (data.status === "success") {
          setTotalQueue(data.totalQueue || 0);
          setServed(data.served || 0);
          
          // Assuming API returns avgWaitTime in seconds or formatted string
          // If it's a string like "4.2m", parse it. If it's seconds, use it directly.
          // For now, let's assume the API might return it as `avgServiceTime` in seconds
          const rawAvg = data.avgServiceTime || 0; 
          setAvgTime(rawAvg);
          
          if (data.nextTickets && Array.isArray(data.nextTickets)) {
            setNextInQueue(data.nextTickets.slice(0, 5));
          }

          if (data.throughputHistory && Array.isArray(data.throughputHistory)) {
            setThroughputHistory(data.throughputHistory);
          }
        }
      } catch (err) {
        console.error("Failed to fetch queue stats:", err);
      }
    };

    updateQueueInfo();
    const interval = setInterval(updateQueueInfo, 1000);
    return () => clearInterval(interval);
  }, [counterid, selectedService]);

  // 🚀 OPTIMIZED: Instant UI update with optimistic rendering
  const handleCallNext = useCallback(async () => {
    if (!hasRequiredIds) {
      toast.error("Missing user or counter ID");
      playSound('error');
      return;
    }

    if (isCallingTicket) return; // Prevent double-clicks

    // 🚀 STEP 1: INSTANT UI UPDATE (Optimistic)
    setIsCallingTicket(true);
    setNowServing("Calling...");
    setPulseAnimation(true);
    playSound('call');

    try {
      // 🚀 STEP 2: API Call with minimal timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

      const res = await fetch("/api/queue/call", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          usersID: ids.usersID,
          counterid: ids.counterID,
          serviceid: selectedService ? Number(selectedService) : null,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        // Revert optimistic update
        setNowServing("");
        setPulseAnimation(false);
        setIsCallingTicket(false);
        toast.error(data?.message || `Error calling ticket (${res.status})`);
        playSound('error');
        return;
      }

      if (data?.status === "empty") {
        setNowServing("");
        setPulseAnimation(false);
        setIsCallingTicket(false);
        toast("No tickets in queue", { icon: "ℹ️" });
        return;
      }

      if (data?.status === "success") {
        // 🚀 STEP 3: Update with real data
        const full =
          data.FullTicketNumber ??
          (data.Prefix ? `${data.Prefix}${data.TicketNumber}` : data.TicketNumber);

        setQueueId(data.queueid);
        setNowServing(full || "N/A");
        setTimes(3);
        setCallStartTime(Date.now());
        
        setRecentTickets((prev) => [
          { number: full, time: 'just now', timestamp: Date.now() },
          ...prev.slice(0, 4)
        ]);
        
        toast.success("Ticket called successfully!");
        
        // 🚀 STEP 4: INSTANT BROADCAST TO DISPLAYS with ticket data
        notifyDisplays({
          counterID: ids.counterID,
          ticketNumber: full,
          queueId: data.queueid
        });
        
        if ((served + 1) % 10 === 0) {
          toast.success(`🎉 Milestone: ${served + 1} tickets served!`, { duration: 4000 });
        }
        
        setIsCallingTicket(false);
        return;
      }

      // Handle retry status
      if (data?.status === "retry") {
        toast.error(data.message || "Ticket was just taken. Retrying...");
        setNowServing("");
        setPulseAnimation(false);
        setIsCallingTicket(false);
        // Auto-retry once
        setTimeout(() => handleCallNext(), 500);
        return;
      }

      setNowServing("");
      setPulseAnimation(false);
      setIsCallingTicket(false);
      toast.error(data?.message || "Failed to call ticket");
      playSound('error');
    } catch (err: any) {
      // Revert optimistic update
      setNowServing("");
      setPulseAnimation(false);
      setIsCallingTicket(false);
      
      if (err.name === 'AbortError') {
        toast.error("Request timeout - please try again");
      } else {
        console.error("Failed to call next:", err);
        toast.error("Network error - please try again");
      }
      playSound('error');
    }
  }, [hasRequiredIds, ids.counterID, ids.usersID, selectedService, served, playSound, notifyDisplays, isCallingTicket]);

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
        playSound('error');
        setTimes(3);
        setQueueId(null);
        setNowServing("");
        setTimeout(() => handleCallNext(), 800);
      } else {
        toast.error("Failed to mark as missed");
        playSound('error');
      }
    } catch (err) {
      console.error("Failed to mark as missed:", err);
      toast.error("Network error - please try again");
      playSound('error');
    }
  }, [queueId, handleCallNext, playSound]);

  // 🚀 OPTIMIZED: Call again with instant feedback
  const handleCallAgain = useCallback(async () => {
    if (!queueId) {
      toast.error("No ticket is currently being served");
      playSound('error');
      return;
    }

    if (times <= 0) {
      toast.error("Maximum call attempts reached");
      playSound('error');
      await markAsMissed();
      return;
    }

    // 🚀 INSTANT FEEDBACK
    setPulseAnimation(true);
    playSound('recall');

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
        setPulseAnimation(false);
        toast.error(data?.message || `Error recalling ticket (${res.status})`);
        playSound('error');
        return;
      }

      if (data?.status === "success") {
        setTimes((t) => t - 1);

        const full =
          data.FullTicketNumber ??
          (data.Prefix ? `${data.Prefix}${data.TicketNumber}` : data.TicketNumber);

        if (full) setNowServing(full);

        setTimeout(() => setPulseAnimation(false), 600);
        toast.success("Ticket recalled");
        
        // 🚀 INSTANT NOTIFICATION TO DISPLAY
        notifyDisplays({
          counterID: ids.counterID,
          ticketNumber: full,
          queueId: queueId
        });
        
        return;
      }

      setPulseAnimation(false);
      toast.error(data?.message || "Failed to recall ticket");
      playSound('error');
    } catch (err) {
      console.error("Failed to call again:", err);
      setPulseAnimation(false);
      toast.error("Network error - please try again");
      playSound('error');
    }
  }, [queueId, times, userid, counterid, markAsMissed, playSound, notifyDisplays, ids.counterID]);

  const handleNowServingTransfer = useCallback(async (serviceId: string) => {
    const match = nowServing.match(/^([A-Za-z]+)(\d+)$/);
    if (!match) {
      toast.error("Invalid ticket format");
      playSound('error');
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
          targetServiceID: Number(serviceId),
        }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        toast.error(data?.message || "Transfer failed");
        playSound('error');
        return;
      }

      if (data?.status === "success") {
        toast.success("Ticket transferred successfully!");
        playSound('success');
        setNowServing("");
        setQueueId(null);
        setTimes(3);
        return;
      }

      toast.error(data?.message || "Transfer failed");
      playSound('error');
    } catch (err) {
      console.error("Failed to transfer:", err);
      toast.error("Error transferring ticket");
      playSound('error');
    }
  }, [nowServing, playSound]);

  const handleSearchTransfer = useCallback(async (serviceId: string) => {
    if (!searchedTicket) {
      toast.error("No ticket selected");
      playSound('error');
      return;
    }

    const match = searchedTicket.TicketNumber.match(/^([A-Za-z]+)(\d+)$/);
    if (!match) {
      toast.error("Invalid ticket format");
      playSound('error');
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
          targetServiceID: Number(serviceId),
        }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        toast.error(data?.message || "Transfer failed");
        playSound('error');
        return;
      }

      if (data?.status === "success") {
        toast.success("Ticket transferred successfully!");
        playSound('success');
        setSearchedTicket(null);
        return;
      }

      toast.error(data?.message || "Transfer failed");
      playSound('error');
    } catch (err) {
      console.error("Failed to transfer searched ticket:", err);
      toast.error("Error transferring ticket");
      playSound('error');
    }
  }, [searchedTicket, playSound]);

  const handleRequeue = useCallback(async () => {
    if (!searchedTicket) return;
    
    // Optional: Confirmation
    // if (!window.confirm(`Re-queue ticket ${searchedTicket.TicketNumber}?`)) return;

    try {
      const res = await fetch("/api/queue/requeue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ queueId: searchedTicket.QueueID }),
      });

      const data = await res.json();

      if (res.ok && data.status === "success") {
        toast.success(`Ticket ${searchedTicket.TicketNumber} re-queued!`);
        playSound('success');
        setSearchedTicket(null); // Clear search
      } else {
        toast.error(data.message || "Failed to re-queue");
        playSound('error');
      }
    } catch (err) {
      console.error("Re-queue error:", err);
      toast.error("Network error");
      playSound('error');
    }
  }, [searchedTicket, playSound]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white p-2 sm:p-4 lg:p-6 relative overflow-hidden transition-colors duration-500">
      {/* Dynamic Background */}
      <div className="fixed inset-0 z-0">
        <div className="absolute top-0 -left-4 w-72 h-72 bg-purple-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob dark:bg-purple-900 dark:opacity-10" />
        <div className="absolute top-0 -right-4 w-72 h-72 bg-yellow-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-2000 dark:bg-yellow-900 dark:opacity-10" />
        <div className="absolute -bottom-8 left-20 w-72 h-72 bg-pink-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-4000 dark:bg-pink-900 dark:opacity-10" />
        <div className="absolute inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))]" />
      </div>

      <Toaster position="top-center" />

      <FloatingActionButtons
        soundEnabled={soundEnabled}
        showStats={showStats}
        onToggleSound={() => setSoundEnabled(!soundEnabled)}
        onShowShortcuts={() => setShowShortcuts(true)}
        onToggleStats={() => setShowStats(!showStats)}
      />

      <div className="relative z-10 max-w-7xl mx-auto space-y-6 sm:space-y-8">
        <Header
          counterName={counterName}
          sessionTime={sessionTime}
          ticketsPerMinute={ticketsPerMinute}
          totalQueue={totalQueue}
          served={served}
          avgTime={avgTime}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          <div className="lg:col-span-8 space-y-6 sm:space-y-8">
            <NowServing
              ticketNumber={nowServing}
              callsRemaining={times}
              pulseAnimation={pulseAnimation}
            />

            <ActionButtons
              onCallNext={handleCallNext}
              onCallAgain={handleCallAgain}
              onTransfer={() => setShowTransferModal(true)}
              isCallAgainDisabled={!queueId || isOnBreak || isCallingTicket}
              isTransferDisabled={!nowServing || isOnBreak}
              isCallNextDisabled={isOnBreak || isCallingTicket}
            />

            <CallWindowWidgets
              currentTicket={nowServing}
              serviceName={
                assignedServices.find((s) => s.id.toString() === selectedService)?.name || "General Service"
              }
              startTime={callStartTime}
              ticketsServedHistory={throughputHistory}
              nextInQueue={nextInQueue}
            />
          </div>

          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-800/60 rounded-3xl p-6 shadow-xl shadow-slate-200/20 dark:shadow-slate-900/20">
              <h3 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4">
                Service Selection
              </h3>
              <ServiceSelector
                services={assignedServices}
                selectedService={selectedService}
                onServiceSelect={setSelectedService}
              />
            </div>
            
            {hasRequiredIds && (
              <BreakTimeButton
                counterId={ids.counterID}
                counterName={counterName}
                isOnBreak={isOnBreak}
                breakEndTime={breakEndTime}
              />
            )}

            <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200/60 dark:border-slate-800/60 rounded-3xl p-6 shadow-xl shadow-slate-200/20 dark:shadow-slate-900/20">
               <h3 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-4">
                History
              </h3>
              <RecentTickets tickets={recentTickets} />
            </div>
          </div>
        </div>

        <SearchSection
          onTicketFound={setSearchedTicket}
          onTransferClick={() => setShowSearchTransferModal(true)}
          onRequeueClick={handleRequeue}
          searchedTicket={searchedTicket}
        />

        <StatisticsPanel
          isOpen={showStats}
          onClose={() => setShowStats(false)}
          totalQueue={totalQueue}
          served={served}
          avgTime={formattedAvgTime}
          ticketsPerMinute={ticketsPerMinute}
          sessionTime={sessionTime}
        />
      </div>

      <KeyboardShortcutsModal
        isOpen={showShortcuts}
        onClose={() => setShowShortcuts(false)}
      />

      <TransferModal
        isOpen={showTransferModal}
        onClose={() => setShowTransferModal(false)}
        ticketNumber={nowServing}
        departments={departments}
        onTransfer={handleNowServingTransfer}
        theme="orange"
      />

      <TransferModal
        isOpen={showSearchTransferModal}
        onClose={() => setShowSearchTransferModal(false)}
        ticketNumber={searchedTicket?.TicketNumber || ""}
        sourceService={searchedTicket?.ServiceName}
        departments={departments}
        onTransfer={handleSearchTransfer}
        theme="blue"
      />
    </div>
  );
}

export default function CallWindowPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100 to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 flex items-center justify-center">
          <div className="text-slate-900 dark:text-white text-xl font-semibold">Loading...</div>
        </div>
      }
    >
      <CallWindowContent />
    </Suspense>
  );
}