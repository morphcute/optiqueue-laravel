//src/hooks/useQueueDisplay.ts
"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  CounterData,
  CallData,
  DisplayData,
  DepartmentTickets,
  Video,
  DisplayLayout,
} from "@/types/queue";

export function useQueueDisplay() {
  const [counters, setCounters] = useState<CounterData[]>([]);
  const [displayData, setDisplayData] = useState<DisplayData>({});
  const [videos, setVideos] = useState<Video[]>([]);
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
  const [departmentTickets, setDepartmentTickets] = useState<DepartmentTickets>({});
  const [currentTime, setCurrentTime] = useState<string>("");
  const [videoVolume, setVideoVolume] = useState(70);
  const [displayLayout, setDisplayLayout] = useState<DisplayLayout>("design1");
  const [playbackMode, setPlaybackMode] = useState<"loop" | "select">("select");
  const [newsItems, setNewsItems] = useState<string[]>([]);
  const [newsEnabled, setNewsEnabled] = useState(false);

  const voiceQueueRef = useRef<string[]>([]);
  const isVoicePlayingRef = useRef(false);
  const prionumberTimersRef = useRef<{ [key: number]: NodeJS.Timeout }>({});
  const announcedIdsRef = useRef<Set<number>>(new Set());
  const channelRef = useRef<BroadcastChannel | null>(null);
  const videoTriggerRef = useRef(0);
  const ticketChannelRef = useRef<BroadcastChannel | null>(null);
  
  // Track initialization - only skip FIRST batch
  const firstLoadCompleteRef = useRef(false);
  
  // 🚀 NEW: Debouncing and concurrent request prevention
  const lastFetchRef = useRef<number>(0);
  const isFetchingRef = useRef(false);

  // Update current time
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Fetch counters
  useEffect(() => {
    const fetchCounters = async () => {
      try {
        const res = await fetch("/api/counters", { cache: "no-store" });
        const data = await res.json();
        if (data.counters) setCounters(data.counters);
      } catch (err) {
        console.error("Failed to fetch counters:", err);
      }
    };
    fetchCounters();
  }, []);

  // Videos and news now come from display-sse (no polling)

  const setupPriorityTimer = (idx: number) => {
    if (prionumberTimersRef.current[idx])
      clearTimeout(prionumberTimersRef.current[idx]);
    prionumberTimersRef.current[idx] = setTimeout(() => {
      setDisplayData((prev) => ({
        ...prev,
        [idx]: { service: "", ticket: "" },
      }));
    }, 120000);
  };

  const blinkElement = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove("animate-pulse-custom");
    void el.offsetWidth;
    el.classList.add("animate-pulse-custom");
    setTimeout(() => el.classList.remove("animate-pulse-custom"), 5000);
  };

  const ackCalls = async (ids: number[]) => {
    if (!ids.length) return;
    try {
      await fetch("/api/queue/ack-calls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ callIds: ids }),
      });
    } catch (err) {
      console.error("Failed to acknowledge calls:", err);
    }
  };

  const normalize = (s: string) => s.replace(/\s/g, "").trim().toLowerCase();

  // 🚀 OPTIMIZED: Debounced call checking with concurrent request prevention
  const checkCalls = useCallback(async () => {
    const now = Date.now();
    
    // 🚀 Prevent too frequent fetches (max 1 per 200ms)
    if (now - lastFetchRef.current < 200) {
      console.log('[Display] 🛑 Fetch debounced - too soon');
      return;
    }

    // 🚀 Prevent concurrent fetches
    if (isFetchingRef.current) {
      console.log('[Display] 🛑 Fetch already in progress');
      return;
    }

    isFetchingRef.current = true;
    lastFetchRef.current = now;

    try {
      const startTime = Date.now();
      
      const res = await fetch(`/api/queue/display-calls?t=${Date.now()}`, {
        cache: "no-store",
        headers: {
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache'
        }
      });
      
      const data = await res.json();
      const duration = Date.now() - startTime;
      
      console.log(`[Display] ⚡ Fetched calls in ${duration}ms`);

      if (data.status !== "success" || !data.calls) return;

      const calls = Array.isArray(data.calls) ? data.calls : [data.calls];
      
      // Skip initial load announcements
      if (!firstLoadCompleteRef.current && calls.length > 0) {
        console.log(`[Voice] 🔇 Initial load - skipping ${calls.length} old announcements`);
        calls.forEach((call: CallData) => {
          announcedIdsRef.current.add(call.CallID);
        });
        firstLoadCompleteRef.current = true;
        
        // Still update display but don't announce
        const toAck: number[] = [];
        calls.forEach((call: CallData) => {
          const idx = counters.findIndex(
            (c) => normalize(c.counterName) === normalize(call.CounterName)
          );
          if (idx !== -1) {
            toAck.push(call.CallID);
            setDisplayData((prev) => ({
              ...prev,
              [idx]: { service: call.ServiceName, ticket: call.TicketNumber },
            }));
            setupPriorityTimer(idx);
            blinkElement(`prionumber-${idx}`);
          }
        });
        await ackCalls(toAck);
        return;
      }

      // Process new calls normally
      const toAck: number[] = [];

      calls.forEach((call: CallData) => {
        if (announcedIdsRef.current.has(call.CallID)) return;

        const idx = counters.findIndex(
          (c) => normalize(c.counterName) === normalize(call.CounterName)
        );
        if (idx === -1) return;

        announcedIdsRef.current.add(call.CallID);
        toAck.push(call.CallID);

        const ticket = call.TicketNumber;

        setDisplayData((prev) => ({
          ...prev,
          [idx]: { service: call.ServiceName, ticket },
        }));

        setupPriorityTimer(idx);
        blinkElement(`prionumber-${idx}`);

        // Voice announcement for NEW tickets only
        // 🚀 FIX: Do NOT split the ticket number with spaces. 
        // Pass "PRY1020" as is so the number converter in useVoiceAnnouncement can handle it properly.
        const msg = `Ticket ${ticket}, proceed to counter ${idx + 1}`;
        
        console.log(`[Voice] 📢 NEW TICKET - Queueing: "${msg}"`);
        console.log(`[Voice] 📊 Queue length before: ${voiceQueueRef.current.length}`);
        
        voiceQueueRef.current.push(msg);
        
        console.log(`[Voice] 📊 Queue length after: ${voiceQueueRef.current.length}`);
        
        // Dispatch event
        if (typeof window !== "undefined") {
          console.log(`[Voice] 🚀 Dispatching playVoice event`);
          window.dispatchEvent(new Event("playVoice"));
        }
      });

      await ackCalls(toAck);
    } catch (err) {
      console.error("Failed to check calls:", err);
    } finally {
      isFetchingRef.current = false;
    }
  }, [counters, voiceQueueRef]);

  const updateDepartmentTable = useCallback(async () => {
    try {
      const res = await fetch("/api/queue/department-tickets", {
        cache: "no-store",
      });
      const data = await res.json();
      if (data.status === "success") setDepartmentTickets(data.tickets);
    } catch (err) {
      console.error("Failed to update department table:", err);
    }
  }, []);

  // 🚀 NEW: Expose manual refresh function
  const refreshDisplayData = useCallback(() => {
    console.log('[Display] 🔄 Manual refresh triggered');
    return checkCalls();
  }, [checkCalls]);

  // Initialize volume, layout, and playback mode + listen for broadcasts
  useEffect(() => {
    const savedVolume = localStorage.getItem("videoVolume");
    const savedLayout = localStorage.getItem("displayLayout");
    const savedMode = localStorage.getItem("playbackMode");
    
    const volumeToSet = savedVolume ? parseInt(savedVolume) : 70;
    const layoutToSet = (savedLayout as DisplayLayout) || ("design1" as DisplayLayout);
    const modeToSet = (savedMode as "loop" | "select") || "select";

    setVideoVolume(volumeToSet);
    setDisplayLayout(layoutToSet);
    setPlaybackMode(modeToSet);

    console.log("[Display] 🎬 Initialized playback mode:", modeToSet);

    let fallbackInterval: NodeJS.Timeout | null = null;

    try {
      channelRef.current = new BroadcastChannel("video-volume");
      channelRef.current.onmessage = (event) => {
        if (event.data.type === "VOLUME_CHANGE") {
          console.log("[Display] 🔊 Volume change received:", event.data.volume);
          setVideoVolume(event.data.volume);
          localStorage.setItem("videoVolume", event.data.volume.toString());
        }
        if (event.data.type === "LAYOUT_CHANGE") {
          console.log("[Display] 🎨 Layout change received:", event.data.layout);
          setDisplayLayout(event.data.layout as DisplayLayout);
          localStorage.setItem("displayLayout", event.data.layout);
          videoTriggerRef.current += 1;
        }
        if (event.data.type === "MODE_CHANGE") {
          console.log("[Display] 🔄 Mode change received:", event.data.mode);
          setPlaybackMode(event.data.mode);
          localStorage.setItem("playbackMode", event.data.mode);
          setCurrentVideoIndex(0); // Reset to first video when mode changes
        }
      };

      // 🚀 OPTIMIZED: Listen for instant ticket call notifications
      ticketChannelRef.current = new BroadcastChannel("ticket-called");
      ticketChannelRef.current.onmessage = (event) => {
        if (event.data.type === "TICKET_CALLED") {
          const latency = Date.now() - (event.data.timestamp || Date.now());
          console.log(`[Display] 🎟️ INSTANT ticket notification (latency: ${latency}ms)`);
          
          // 🚀 INSTANT REFRESH - bypasses debouncing for user-triggered calls
          lastFetchRef.current = 0; // Reset debounce timer
          checkCalls();
        }
      };

      console.log('[Display] 🎯 BroadcastChannel listeners activated');
    } catch (err) {
      console.warn('[Display] BroadcastChannel not supported, using fallback:', err);
      
      // Fallback for browsers without BroadcastChannel
      fallbackInterval = setInterval(() => {
        const v = localStorage.getItem("videoVolume");
        const l = localStorage.getItem("displayLayout");
        const m = localStorage.getItem("playbackMode");
        
        if (v) setVideoVolume((prev) => (prev !== parseInt(v) ? parseInt(v) : prev));
        if (l && l !== displayLayout) {
          setDisplayLayout(l as DisplayLayout);
          videoTriggerRef.current += 1;
        }
        if (m && m !== playbackMode) {
          setPlaybackMode(m as "loop" | "select");
          setCurrentVideoIndex(0);
        }
      }, 500);
    }

    return () => {
      if (fallbackInterval) clearInterval(fallbackInterval);
      if (channelRef.current) channelRef.current.close();
      if (ticketChannelRef.current) ticketChannelRef.current.close();
    };
  }, [displayLayout, playbackMode, checkCalls]);

  // SSE: single connection for display-calls + department_tickets (replaces polling)
  useEffect(() => {
    if (!counters.length) return;

    console.log("[Display] 🔧 Connecting to display SSE with", counters.length, "counters");

    const processIncomingCalls = (calls: CallData[]) => {
      if (!calls?.length) return;
      const toAck: number[] = [];
      calls.forEach((call: CallData) => {
        if (announcedIdsRef.current.has(call.CallID)) return;
        const idx = counters.findIndex(
          (c) => normalize(c.counterName) === normalize(call.CounterName)
        );
        if (idx === -1) return;
        announcedIdsRef.current.add(call.CallID);
        toAck.push(call.CallID);
        setDisplayData((prev) => ({
          ...prev,
          [idx]: { service: call.ServiceName, ticket: call.TicketNumber },
        }));
        setupPriorityTimer(idx);
        blinkElement(`prionumber-${idx}`);
        const msg = `Ticket ${call.TicketNumber}, proceed to counter ${idx + 1}`;
        voiceQueueRef.current.push(msg);
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("playVoice"));
        }
      });
      if (toAck.length) ackCalls(toAck);
    };

    checkCalls();
    updateDepartmentTable();

    const es = new EventSource("/api/queue/display-sse");
    es.addEventListener("department_tickets", (e: MessageEvent) => {
      try {
        const data = JSON.parse(e.data);
        if (data.status === "success" && data.tickets)
          setDepartmentTickets(data.tickets);
      } catch (err) {
        console.error("Failed to parse department_tickets SSE", err);
      }
    });
    es.addEventListener("calls", (e: MessageEvent) => {
      try {
        const data = JSON.parse(e.data);
        if (data.status === "success" && data.calls)
          processIncomingCalls(Array.isArray(data.calls) ? data.calls : [data.calls]);
      } catch (err) {
        console.error("Failed to parse calls SSE", err);
      }
    });
    es.addEventListener("videos", (e: MessageEvent) => {
      try {
        const data = JSON.parse(e.data);
        const rawVideos = data.videos || [];
        let playableVideos: Video[];
        if (playbackMode === "select") {
          const selected = rawVideos.find((v: Video) => v.isSelected === 1);
          playableVideos = selected ? [selected] : [];
        } else {
          playableVideos = rawVideos.filter((v: Video) => v.isLoop === 1);
        }
        setVideos((prev) => {
          const prevIds = prev.map((v) => v.id).sort().join(",");
          const newIds = playableVideos.map((v: Video) => v.id).sort().join(",");
          if (prevIds !== newIds) setCurrentVideoIndex(0);
          return prevIds === newIds ? prev : playableVideos;
        });
      } catch (err) {
        console.error("Failed to parse videos SSE", err);
      }
    });
    es.addEventListener("news", (e: MessageEvent) => {
      try {
        const data = JSON.parse(e.data);
        setNewsEnabled(data.enabled ?? false);
        if (data.items && Array.isArray(data.items)) {
          const active = data.items
            .filter((item: { active?: boolean }) => item.active !== false)
            .map((item: { message?: string }) => item.message || "");
          setNewsItems(active);
        } else {
          setNewsItems([]);
        }
      } catch (err) {
        console.error("Failed to parse news SSE", err);
      }
    });
    es.onerror = () => {
      es.close();
    };

    return () => {
      es.close();
    };
  }, [counters.length, checkCalls, updateDepartmentTable, playbackMode]);

  return {
    counters,
    displayData,
    videos,
    currentVideoIndex,
    setCurrentVideoIndex,
    departmentTickets,
    currentTime,
    videoVolume,
    displayLayout,
    playbackMode,
    newsItems,
    newsEnabled,
    voiceQueueRef,
    isVoicePlayingRef,
    videoTriggerRef,
    refreshDisplayData,
  };
}