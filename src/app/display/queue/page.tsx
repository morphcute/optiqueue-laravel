"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";

interface CounterData {
  CountersID: number;
  counterName: string;
  status: string;
  AssignedService: number;
}

interface CallData {
  CallID: number;
  CounterName: string;
  CountersID: number;
  Prefix: string;
  TicketNumber: string;
  ServiceName: string;
}

interface Video {
  id: number;
  title: string;
  url: string;
  isLoop: number;
  isSelected: number;
}

type DisplayLayout = "design1" | "design2";

/* ===== DESIGN 1 (RED) COLLAGE ===== */
function CounterCollageRed({
  counters,
  displayData,
}: {
  counters: CounterData[];
  displayData: { [key: number]: { service: string; ticket: string } };
}) {
  const count = counters.length;

  let rowClass = "auto-rows-[minmax(220px,1fr)]";
  if (count >= 3 && count <= 4) {
    rowClass = "auto-rows-[minmax(180px,1fr)]";
  } else if (count >= 5) {
    rowClass = "auto-rows-[minmax(140px,1fr)]";
  }

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="border-b border-border px-4 py-2.5">
        <h2 className="text-center text-base md:text-lg font-semibold uppercase tracking-[0.25em] text-muted-foreground">
          Service Status
        </h2>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3">
        <div className={`grid w-full gap-3 grid-cols-1 ${rowClass}`}>
          {counters.map((counter, index) => {
            const service = displayData[index]?.service || "—";
            const ticket = displayData[index]?.ticket || "";

            return (
              <div
                key={counter.CountersID}
                className="flex h-full flex-col justify-between rounded-2xl border border-border bg-background/95 px-4 py-3 shadow-sm"
              >
                <div className="flex items-center gap-4">
                  {/* Counter bubble */}
                  <div className="flex flex-col items-center justify-center">
                    <span className="text-xs md:text-base font-semibold uppercase tracking-wide text-muted-foreground">
                      Counter
                    </span>
                    <span className="mt-1 inline-flex h-10 w-10 items-center justify-center rounded-md bg-primary text-base md:text-lg font-bold text-primary-foreground">
                      {index + 1}
                    </span>
                  </div>

                  {/* Ticket (wide) + Service (narrow) */}
                  <div className="flex-1 flex gap-4 items-center">
                    {/* Ticket - wide, bright, big text */}
                    <div className="flex-1">
                      <span className="text-xs md:text-base font-semibold uppercase tracking-wide text-muted-foreground">
                        Ticket
                      </span>
                      <div
                        id={`prionumber-${index}`}
                        className="mt-1 flex min-h-[3.2rem] items-center justify-center rounded-md bg-slate-100 px-3 py-2 text-2xl md:text-3xl font-black tracking-[0.4em] text-slate-900"
                      >
                        {ticket || "—"}
                      </div>
                    </div>

                    {/* Service - narrower field */}
                    <div className="w-[40%] min-w-[180px]">
                      <span className="text-xs md:text-base font-semibold uppercase tracking-wide text-muted-foreground">
                        Service
                      </span>
                      <div className="mt-1 w-full rounded-md border border-border bg-card px-2 py-1.5">
                        <p className="truncate text-base md:text-lg font-medium text-foreground">
                          {service}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ===== DESIGN 2 (PURPLE) COLLAGE ===== */
function CounterCollagePurple({
  counters,
  displayData,
}: {
  counters: CounterData[];
  displayData: { [key: number]: { service: string; ticket: string } };
}) {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border-4 border-purple-500 bg-card shadow-2xl">
      <div className="border-b border-border bg-slate-50/60 px-4 py-2.5">
        <h2 className="text-center text-base md:text-lg font-semibold uppercase tracking-[0.25em] text-slate-600">
          Service Status
        </h2>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3">
        <div className="grid w-full grid-cols-1 gap-4 auto-rows-[minmax(180px,1fr)] md:grid-cols-2 md:auto-rows-[minmax(200px,1fr)]">
          {counters.map((counter, index) => {
            const service = displayData[index]?.service || "—";
            const ticket = displayData[index]?.ticket || "";

            return (
              <div
                key={counter.CountersID}
                className="flex flex-col justify-between rounded-2xl border border-purple-200 bg-gradient-to-br from-slate-50 to-slate-100 px-4 py-3 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <div className="flex flex-col items-center justify-center">
                    <span className="text-xs md:text-base font-semibold uppercase tracking-wide text-purple-700">
                      Counter
                    </span>
                    <span className="mt-1 inline-flex h-10 w-10 items-center justify-center rounded-md bg-gradient-to-br from-purple-600 to-pink-600 text-base md:text-lg font-bold text-white shadow">
                      {index + 1}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <span className="text-xs md:text-base font-semibold uppercase tracking-wide text-purple-700">
                      Service
                    </span>
                    <div className="mt-1 w-full rounded-md border border-purple-200 bg-white px-2 py-1.5">
                      <p className="truncate text-base md:text-lg font-semibold text-slate-800">
                        {service}
                      </p>
                    </div>

                    <div className="mt-3">
                      <span className="text-xs md:text-base font-semibold uppercase tracking-wide text-purple-700">
                        Ticket
                      </span>
                      {ticket ? (
                        <div
                          id={`prionumber-${index}`}
                          className="mt-1 flex min-h-[3rem] items-center justify-center rounded-md bg-gradient-to-r from-purple-600 to-pink-600 px-2 py-2 text-2xl md:text-3xl font-black tracking-[0.3em] text-white shadow-md"
                        >
                          {ticket}
                        </div>
                      ) : (
                        <div className="mt-1 flex min-h-[3rem] items-center justify-center rounded-md bg-slate-200 text-lg font-semibold text-slate-400">
                          —
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function QueueDisplayPage() {
  const [counters, setCounters] = useState<CounterData[]>([]);
  const [displayData, setDisplayData] = useState<{
    [key: number]: { service: string; ticket: string };
  }>({});
  const [videos, setVideos] = useState<Video[]>([]);
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
  const [departmentTickets, setDepartmentTickets] = useState<{
    [key: string]: string[];
  }>({});
  const [currentTime, setCurrentTime] = useState<string>("");
  const [videoVolume, setVideoVolume] = useState(70);
  const [displayLayout, setDisplayLayout] =
    useState<DisplayLayout>("design1");

  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const voiceQueueRef = useRef<string[]>([]);
  const isVoicePlayingRef = useRef(false);
  const prionumberTimersRef = useRef<{ [key: number]: NodeJS.Timeout }>(
    {},
  );
  const announcedIdsRef = useRef<Set<number>>(new Set());
  const channelRef = useRef<BroadcastChannel | null>(null);
  const isInitialLoadRef = useRef(true);

  // persisted settings + broadcast
  useEffect(() => {
    const savedVolume = localStorage.getItem("videoVolume");
    const savedLayout = localStorage.getItem("displayLayout");
    const volumeToSet = savedVolume ? parseInt(savedVolume) : 70;
    const layoutToSet =
      (savedLayout as DisplayLayout) || ("design1" as DisplayLayout);

    setVideoVolume(volumeToSet);
    setDisplayLayout(layoutToSet);

    if (videoRef.current) videoRef.current.volume = volumeToSet / 100;

    let fallbackInterval: NodeJS.Timeout | null = null;

    try {
      channelRef.current = new BroadcastChannel("video-volume");
      channelRef.current.onmessage = (event) => {
        if (event.data.type === "VOLUME_CHANGE")
          setVideoVolume(event.data.volume);
        if (event.data.type === "LAYOUT_CHANGE")
          setDisplayLayout(event.data.layout);
      };
    } catch {
      fallbackInterval = setInterval(() => {
        const v = localStorage.getItem("videoVolume");
        const l = localStorage.getItem("displayLayout");
        if (v)
          setVideoVolume((prev) =>
            prev !== parseInt(v) ? parseInt(v) : prev,
          );
        if (l) setDisplayLayout(l as DisplayLayout);
      }, 500);
    }

    return () => {
      if (fallbackInterval) clearInterval(fallbackInterval);
      if (channelRef.current) channelRef.current.close();
    };
  }, []);

  useEffect(() => {
    if (videoRef.current) videoRef.current.volume = videoVolume / 100;
  }, [videoVolume]);

  // preload audio
  useEffect(() => {
    if (audioRef.current) audioRef.current.load();
  }, []);

  // responsiveVoice
  useEffect(() => {
    if ((window as any).responsiveVoice) return;
    const script = document.createElement("script");
    script.src =
      "https://code.responsivevoice.org/responsivevoice.js?key=z39BXOJ0";
    script.async = true;
    document.body.appendChild(script);
    return () => {
      if (document.body.contains(script))
        document.body.removeChild(script);
    };
  }, []);

  // clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // counters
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

  // videos
  useEffect(() => {
    const fetchVideos = async () => {
      try {
        const res = await fetch("/api/videos", { cache: "no-store" });
        const data = await res.json();

        const selectedVideo = (data.videos || []).find(
          (v: Video) => v.isSelected === 1,
        );

        let playableVideos: Video[];
        if (selectedVideo) {
          playableVideos = [selectedVideo];
        } else {
          playableVideos = (data.videos || []).filter(
            (v: Video) => v.isLoop === 1,
          );
        }

        setVideos((prev) => {
          const prevIds = prev.map((v) => v.id).sort().join(",");
          const newIds = playableVideos
            .map((v: Video) => v.id)
            .sort()
            .join(",");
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

  // video playback
  useEffect(() => {
    if (videos.length === 0 || !videoRef.current) return;

    const videoElement = videoRef.current;
    const currentVideo = videos[currentVideoIndex];
    if (!currentVideo) return;

    let videoUrl = currentVideo.url;
    if (!videoUrl.startsWith("http") && !videoUrl.startsWith("/"))
      videoUrl = "/" + videoUrl;

    videoElement.src = videoUrl;

    const savedVolume = localStorage.getItem("videoVolume");
    videoElement.volume = savedVolume ? parseInt(savedVolume) / 100 : 0.7;

    videoElement.oncanplay = () => {
      videoElement.play().catch(() => {});
    };

    videoElement.onended = () => {
      if (videos.length > 1) {
        setCurrentVideoIndex(
          (prev) => (prev + 1) % videos.length,
        );
      } else if (videos.length === 1 && currentVideo.isLoop === 1) {
        videoElement.currentTime = 0;
        videoElement.play().catch(() => {});
      }
    };

    videoElement.load();
    return () => {
      videoElement.oncanplay = null;
      videoElement.onended = null;
    };
  }, [videos, currentVideoIndex]);

  const playDingSound = async (): Promise<void> =>
    new Promise((resolve) => {
      if (videoRef.current) videoRef.current.muted = true;

      if (!audioRef.current) {
        resolve();
        return;
      }

      audioRef.current.currentTime = 0;
      const playPromise = audioRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => resolve());
      }

      const timeoutId = setTimeout(resolve, 3000);

      const handleEnded = () => {
        clearTimeout(timeoutId);
        audioRef.current?.removeEventListener("ended", handleEnded);
        resolve();
      };

      audioRef.current.addEventListener("ended", handleEnded, {
        once: true,
      });
    });

  const playVoiceMessage = async (message: string): Promise<void> =>
    new Promise((resolve) => {
      const responsiveVoice = (window as any).responsiveVoice;
      if (!responsiveVoice) {
        resolve();
        return;
      }

      responsiveVoice.speak(message, "US English Female", {
        rate: 0.9,
        onend: resolve,
        onerror: () => resolve(),
      });
    });

  const playNextVoice = async () => {
    if (voiceQueueRef.current.length === 0) {
      isVoicePlayingRef.current = false;
      if (videoRef.current) {
        const savedVolume = localStorage.getItem("videoVolume");
        videoRef.current.muted = false;
        videoRef.current.volume = savedVolume
          ? parseInt(savedVolume) / 100
          : 0.7;
      }
      return;
    }

    const message = voiceQueueRef.current.shift() || "";
    isVoicePlayingRef.current = true;

    try {
      await playDingSound();
      await playVoiceMessage(message);
      isVoicePlayingRef.current = false;
      playNextVoice();
    } catch {
      isVoicePlayingRef.current = false;
      if (videoRef.current) {
        const savedVolume = localStorage.getItem("videoVolume");
        videoRef.current.muted = false;
        videoRef.current.volume = savedVolume
          ? parseInt(savedVolume) / 100
          : 0.7;
      }
      playNextVoice();
    }
  };

  const blinkElement = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove("animate-pulse-custom");
    void el.offsetWidth;
    el.classList.add("animate-pulse-custom");
    setTimeout(() => el.classList.remove("animate-pulse-custom"), 5000);
  };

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

  const normalize = (s: string) =>
    s.replace(/\s/g, "").trim().toLowerCase();

  const checkCalls = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/queue/display-calls?t=${Date.now()}`,
        { cache: "no-store" },
      );
      const data = await res.json();

      if (data.status !== "success" || !data.calls) return;

      const calls = Array.isArray(data.calls)
        ? data.calls
        : [data.calls];
      const toAck: number[] = [];

      calls.forEach((call: CallData) => {
        if (announcedIdsRef.current.has(call.CallID)) return;

        const idx = counters.findIndex(
          (c) => normalize(c.counterName) === normalize(call.CounterName),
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
          if (!isVoicePlayingRef.current) playNextVoice();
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

  /* ===== DESIGN 1 RENDER ===== */
  if (displayLayout === "design1") {
    return (
      <div className="flex h-screen w-screen flex-col overflow-hidden bg-black">
        <audio ref={audioRef} src="/sounds/callin.mp3" preload="auto" />

        <div className="flex-shrink-0 border-b-2 border-red-900 bg-gradient-to-r from-red-800 via-red-700 to-red-800 px-3 py-2 shadow-2xl">
          <div className="flex items-center justify-between gap-2">
            <Image
              src="/assets/img/OptiQueue.png"
              alt="Logo"
              width={60}
              height={30}
              priority
              className="object-contain"
            />
            <div className="min-w-0 flex-1 text-center">
              <h1 className="text-2xl md:text-3xl font-black tracking-wider text-white drop-shadow-lg">
                OptiQueue
              </h1>
              <p className="text-xs md:text-sm font-semibold text-white opacity-90">
                MANUEL S. ENVERGA UNIVERSITY FOUNDATION - CANDELARIA INC.
              </p>
            </div>
            <div className="flex-shrink-0 font-mono text-sm md:text-lg font-bold text-white">
              {currentTime}
            </div>
          </div>
        </div>

        <div className="flex flex-1 gap-3 overflow-hidden p-2">
          <div className="flex w-1/3 flex-col gap-3 overflow-hidden">
            <div className="relative flex-1 overflow-hidden rounded-xl border border-border bg-black shadow-xl">
              <video
                ref={videoRef}
                className="h-full w-full bg-black object-contain"
              />
              {videos.length > 1 && (
                <div className="absolute bottom-2 right-2 rounded-full bg-black/70 px-3 py-1 text-xs font-bold text-white">
                  {currentVideoIndex + 1} / {videos.length}
                </div>
              )}
            </div>

            {Object.keys(departmentTickets).length > 0 && (
              <div className="flex-shrink-0 rounded-xl border border-border bg-card shadow-sm">
                <div className="border-b border-border px-3 py-1.5">
                  <h2 className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground">
                    Waiting
                  </h2>
                </div>
                <div className="grid max-h-[130px] grid-cols-3 gap-1.5 overflow-y-auto p-2">
                  {Object.entries(departmentTickets).map(
                    ([dept, tickets]) => (
                      <div key={dept} className="space-y-1">
                        <div className="rounded-md bg-primary px-1.5 py-1 text-center text-[11px] font-semibold uppercase tracking-wide text-primary-foreground">
                          {dept}
                        </div>
                        {(tickets as string[]).slice(0, 2).map((ticket, idx) => (
                          <div
                            key={idx}
                            className={`rounded-md px-1.5 py-1 text-center text-xs font-bold ${
                              ticket === "-"
                                ? "bg-muted text-muted-foreground"
                                : idx === 0
                                ? "bg-yellow-400 text-slate-900"
                                : "bg-blue-200 text-slate-900"
                            }`}
                          >
                            {ticket}
                          </div>
                        ))}
                      </div>
                    ),
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="w-2/3 overflow-hidden">
            <CounterCollageRed
              counters={counters}
              displayData={displayData}
            />
          </div>
        </div>

        <div className="flex-shrink-0 border-t-2 border-red-700 bg-gradient-to-r from-red-900 via-red-800 to-red-900 py-1 text-center text-white">
          <div className="text-xs font-semibold">
            ©2025 Manuel S. Enverga University Foundation - Candelaria Inc. All
            Rights Reserved.
          </div>
          <div className="text-xs opacity-85">
            Developers: Kim Lester L. Evangelista &amp; Ronnel F. Maala
          </div>
        </div>

        <style jsx>{`
          @keyframes pulse-custom {
            0%,
            100% {
              opacity: 1;
              transform: scale(1);
            }
            50% {
              opacity: 0.5;
              transform: scale(1.08);
            }
          }
          .animate-pulse-custom {
            animation: pulse-custom 0.6s ease-in-out 5;
          }
        `}</style>
      </div>
    );
  }

  /* ===== DESIGN 2 RENDER (WAITING COPIED FROM DESIGN 1) ===== */
  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <audio ref={audioRef} src="/sounds/callin.mp3" preload="auto" />

      <div className="flex-shrink-0 border-b-4 border-purple-400 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 shadow-2xl">
        <div className="flex items-center justify-between gap-6 px-6 py-4">
          <div className="flex-shrink-0">
            <Image
              src="/assets/img/OptiQueue.png"
              alt="Logo"
              width={60}
              height={60}
              className="rounded-lg shadow-lg"
            />
          </div>
          <div className="flex-1 text-center">
            <h1 className="text-4xl font-black tracking-tighter text-white drop-shadow-lg">
              OptiQueue
            </h1>
            <p className="mt-1 text-sm font-semibold text-purple-100">
              MANUEL S. ENVERGA UNIVERSITY FOUNDATION
            </p>
          </div>
          <div className="flex-shrink-0 rounded-xl bg-white/10 px-4 py-2 backdrop-blur-sm">
            <span className="font-mono text-lg font-bold text-white">
              {currentTime}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-1 gap-6 overflow-hidden p-6">
        <div className="flex h-full w-[40%] flex-col gap-4">
          <div className="group relative min-h-0 flex-1 overflow-hidden rounded-2xl border border-purple-500 bg-black shadow-2xl">
            <video
              ref={videoRef}
              className="h-full w-full bg-black object-contain"
            />
            {videos.length > 1 && (
              <div className="absolute bottom-4 right-4 rounded-full bg-black/80 px-3 py-1 text-sm font-bold text-white transition group-hover:bg-black/90">
                {currentVideoIndex + 1} / {videos.length}
              </div>
            )}
          </div>

          {/* Waiting copied from design 1 */}
          {Object.keys(departmentTickets).length > 0 && (
            <div className="flex-shrink-0 rounded-xl border border-border bg-card shadow-sm">
              <div className="border-b border-border px-3 py-1.5">
                <h2 className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground">
                  Waiting
                </h2>
              </div>
              <div className="grid max-h-[130px] grid-cols-3 gap-1.5 overflow-y-auto p-2">
                {Object.entries(departmentTickets).map(
                  ([dept, tickets]) => (
                    <div key={dept} className="space-y-1">
                      <div className="rounded-md bg-primary px-1.5 py-1 text-center text-[11px] font-semibold uppercase tracking-wide text-primary-foreground">
                        {dept}
                      </div>
                      {(tickets as string[]).slice(0, 2).map((ticket, idx) => (
                        <div
                          key={idx}
                          className={`rounded-md px-1.5 py-1 text-center text-xs font-bold ${
                            ticket === "-"
                              ? "bg-muted text-muted-foreground"
                              : idx === 0
                              ? "bg-yellow-400 text-slate-900"
                              : "bg-blue-200 text-slate-900"
                          }`}
                        >
                          {ticket}
                        </div>
                      ))}
                    </div>
                  ),
                )}
              </div>
            </div>
          )}
        </div>

        <div className="h-full w-[60%] overflow-hidden">
          <CounterCollagePurple
            counters={counters}
            displayData={displayData}
          />
        </div>
      </div>

      <div className="flex-shrink-0 border-t-4 border-purple-500 bg-gradient-to-r from-slate-900 to-slate-800 px-6 py-3">
        <div className="space-y-1 text-center text-xs text-slate-300">
          <p className="font-semibold">
            ©2025 Manuel S. Enverga University Foundation - Candelaria Inc.
          </p>
          <p className="text-slate-400">
            Developers: Kim Lester L. Evangelista &amp; Ronnel F. Maala
          </p>
        </div>
      </div>

      <style jsx>{`
        @keyframes pulse-custom {
          0%,
          100% {
            opacity: 1;
            transform: scale(1);
          }
          50% {
            opacity: 0.5;
            transform: scale(1.05);
          }
        }
        .animate-pulse-custom {
          animation: pulse-custom 0.6s ease-in-out 5;
        }

        * {
          box-sizing: border-box;
        }
        html,
        body {
          width: 100%;
          height: 100%;
          margin: 0;
          padding: 0;
          overflow: hidden;
        }
      `}</style>
    </div>
  );
}
