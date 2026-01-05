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

  const voiceQueueRef = useRef<string[]>([]);
  const isVoicePlayingRef = useRef(false);
  const prionumberTimersRef = useRef<{ [key: number]: NodeJS.Timeout }>({});
  const announcedIdsRef = useRef<Set<number>>(new Set());
  const channelRef = useRef<BroadcastChannel | null>(null);
  const isInitialLoadRef = useRef(true);
  const videoTriggerRef = useRef(0); // Add this to force video reload

  // Initialize volume and layout from localStorage
  useEffect(() => {
    const savedVolume = localStorage.getItem("videoVolume");
    const savedLayout = localStorage.getItem("displayLayout");
    const volumeToSet = savedVolume ? parseInt(savedVolume) : 70;
    const layoutToSet = (savedLayout as DisplayLayout) || ("design1" as DisplayLayout);

    setVideoVolume(volumeToSet);
    setDisplayLayout(layoutToSet);

    let fallbackInterval: NodeJS.Timeout | null = null;

    try {
      channelRef.current = new BroadcastChannel("video-volume");
      channelRef.current.onmessage = (event) => {
        if (event.data.type === "VOLUME_CHANGE") setVideoVolume(event.data.volume);
        if (event.data.type === "LAYOUT_CHANGE") {
          setDisplayLayout(event.data.layout as DisplayLayout);
          // Force video reload when layout changes
          videoTriggerRef.current += 1;
        }
      };
    } catch {
      fallbackInterval = setInterval(() => {
        const v = localStorage.getItem("videoVolume");
        const l = localStorage.getItem("displayLayout");
        if (v) setVideoVolume((prev) => (prev !== parseInt(v) ? parseInt(v) : prev));
        if (l && l !== displayLayout) {
          setDisplayLayout(l as DisplayLayout);
          videoTriggerRef.current += 1;
        }
      }, 500);
    }

    return () => {
      if (fallbackInterval) clearInterval(fallbackInterval);
      if (channelRef.current) channelRef.current.close();
    };
  }, [displayLayout]);

  // ... rest of your code stays the same ...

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

  // Fetch videos
  useEffect(() => {
    const fetchVideos = async () => {
      try {
        const res = await fetch("/api/videos", { cache: "no-store" });
        const data = await res.json();

        const selectedVideo = (data.videos || []).find(
          (v: Video) => v.isSelected === 1
        );

        let playableVideos: Video[];
        if (selectedVideo) {
          playableVideos = [selectedVideo];
        } else {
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
  }, []);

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
    } catch {}
  };

  const normalize = (s: string) => s.replace(/\s/g, "").trim().toLowerCase();

  const checkCalls = useCallback(async () => {
    try {
      const res = await fetch(`/api/queue/display-calls?t=${Date.now()}`, {
        cache: "no-store",
      });
      const data = await res.json();

      if (data.status !== "success" || !data.calls) return;

      const calls = Array.isArray(data.calls) ? data.calls : [data.calls];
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

        if (!isInitialLoadRef.current) {
          const msg = `Ticket Number ${ticket}, at Counter ${idx + 1}`;
          voiceQueueRef.current.push(msg);
          if (!isVoicePlayingRef.current && typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("playVoice"));
          }
        }
      });

      await ackCalls(toAck);
      isInitialLoadRef.current = false;
    } catch {}
  }, [counters]);

  const updateDepartmentTable = useCallback(async () => {
    try {
      const res = await fetch("/api/queue/department-tickets", {
        cache: "no-store",
      });
      const data = await res.json();
      if (data.status === "success") setDepartmentTickets(data.tickets);
    } catch {}
  }, []);

  useEffect(() => {
    if (!counters.length) return;
    checkCalls();
    updateDepartmentTable();
    const callInterval = setInterval(checkCalls, 3000);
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
    voiceQueueRef,
    isVoicePlayingRef,
    videoTriggerRef, // Return this so page can use it as key
  };
}
