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

  const voiceQueueRef = useRef<string[]>([]);
  const isVoicePlayingRef = useRef(false);
  const prionumberTimersRef = useRef<{ [key: number]: NodeJS.Timeout }>({});
  const announcedIdsRef = useRef<Set<number>>(new Set());
  const channelRef = useRef<BroadcastChannel | null>(null);
  const videoTriggerRef = useRef(0);
  const ticketChannelRef = useRef<BroadcastChannel | null>(null);
  
  // Track initialization - only skip FIRST batch
  const firstLoadCompleteRef = useRef(false);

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

  // Fetch videos based on playback mode
  useEffect(() => {
    const fetchVideos = async () => {
      try {
        const res = await fetch("/api/videos", { cache: "no-store" });
        const data = await res.json();

        let playableVideos: Video[];

        if (playbackMode === "select") {
          // In SELECT mode: only play the selected video
          const selectedVideo = (data.videos || []).find(
            (v: Video) => v.isSelected === 1
          );
          playableVideos = selectedVideo ? [selectedVideo] : [];
        } else {
          // In LOOP mode: play all videos marked for looping
          playableVideos = (data.videos || []).filter((v: Video) => v.isLoop === 1);
        }

        setVideos((prev) => {
          const prevIds = prev.map((v) => v.id).sort().join(",");
          const newIds = playableVideos.map((v: Video) => v.id).sort().join(",");
          if (prevIds !== newIds) {
            setCurrentVideoIndex(0);
            return playableVideos;
          }
          return prev;
        });
      } catch (err) {
        console.error("Failed to fetch videos:", err);
      }
    };

    fetchVideos();
    const videoInterval = setInterval(fetchVideos, 5000);
    return () => clearInterval(videoInterval);
  }, [playbackMode]);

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

  const checkCalls = useCallback(async () => {
    try {
      const res = await fetch(`/api/queue/display-calls?t=${Date.now()}`, {
        cache: "no-store",
        headers: {
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache'
        }
      });
      const data = await res.json();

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
        const ticketForVoice = ticket.split('').join(' ');
        const msg = `Ticket ${ticketForVoice}, proceed to counter ${idx + 1}`;
        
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

      // Listen for instant ticket call notifications
      ticketChannelRef.current = new BroadcastChannel("ticket-called");
      ticketChannelRef.current.onmessage = (event) => {
        if (event.data.type === "TICKET_CALLED") {
          console.log("[Display] 🎟️ Instant ticket notification received");
          checkCalls();
        }
      };
    } catch {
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

  // Setup intervals
  useEffect(() => {
    if (!counters.length) return;
    
    console.log("[Voice] 🔧 Setting up intervals with", counters.length, "counters");
    
    checkCalls();
    updateDepartmentTable();
    
    // Fast polling for real-time updates
    const callInterval = setInterval(checkCalls, 500);
    const deptInterval = setInterval(updateDepartmentTable, 1000);
    
    return () => {
      clearInterval(callInterval);
      clearInterval(deptInterval);
    };
  }, [counters.length, checkCalls, updateDepartmentTable]);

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
    voiceQueueRef,
    isVoicePlayingRef,
    videoTriggerRef,
  };
}