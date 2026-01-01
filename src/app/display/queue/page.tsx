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

export default function QueueDisplayPage() {
  const [counters, setCounters] = useState<CounterData[]>([]);
  const [displayData, setDisplayData] = useState<{ [key: number]: { service: string; ticket: string } }>({});
  const [videos, setVideos] = useState<Video[]>([]);
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
  const [departmentTickets, setDepartmentTickets] = useState<{ [key: string]: string[] }>({});
  const [currentTime, setCurrentTime] = useState<string>("");
  const [videoVolume, setVideoVolume] = useState(70);
  const [displayLayout, setDisplayLayout] = useState<"design1" | "design2">("design1");

  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const voiceQueueRef = useRef<string[]>([]);
  const isVoicePlayingRef = useRef(false);
  const prionumberTimersRef = useRef<{ [key: number]: NodeJS.Timeout }>({});
  const announcedIdsRef = useRef<Set<number>>(new Set());
  const channelRef = useRef<BroadcastChannel | null>(null);
  const isInitialLoadRef = useRef(true);

  // Persisted settings (volume + layout) + broadcast updates
  useEffect(() => {
    const savedVolume = localStorage.getItem("videoVolume");
    const savedLayout = localStorage.getItem("displayLayout");
    const volumeToSet = savedVolume ? parseInt(savedVolume) : 70;
    const layoutToSet = (savedLayout as "design1" | "design2") || "design1";

    setVideoVolume(volumeToSet);
    setDisplayLayout(layoutToSet);

    if (videoRef.current) videoRef.current.volume = volumeToSet / 100;

    let fallbackInterval: NodeJS.Timeout | null = null;

    try {
      channelRef.current = new BroadcastChannel("video-volume");
      channelRef.current.onmessage = (event) => {
        if (event.data.type === "VOLUME_CHANGE") setVideoVolume(event.data.volume);
        if (event.data.type === "LAYOUT_CHANGE") setDisplayLayout(event.data.layout);
      };
    } catch {
      fallbackInterval = setInterval(() => {
        const v = localStorage.getItem("videoVolume");
        const l = localStorage.getItem("displayLayout");
        if (v) setVideoVolume((prev) => (prev !== parseInt(v) ? parseInt(v) : prev));
        if (l) setDisplayLayout(l as "design1" | "design2");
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

  // Preload audio
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.load();
    }
  }, []);

  // ResponsiveVoice
  useEffect(() => {
    if ((window as any).responsiveVoice) return;
    const script = document.createElement("script");
    script.src = "https://code.responsivevoice.org/responsivevoice.js?key=z39BXOJ0";
    script.async = true;
    document.body.appendChild(script);
    return () => {
      if (document.body.contains(script)) document.body.removeChild(script);
    };
  }, []);

  // Clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Counters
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

  useEffect(() => {
  const fetchVideos = async () => {
    try {
      const res = await fetch("/api/videos", { cache: "no-store" });
      const data = await res.json();
      
      // ✅ FIXED: Check if there's a selected video first
      const selectedVideo = (data.videos || []).find((v: Video) => v.isSelected === 1);
      
      let playableVideos: Video[];
      
      if (selectedVideo) {
        // If a video is selected, ONLY play that one
        playableVideos = [selectedVideo];
      } else {
        // If no video is selected, play all loop videos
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

  // Video playback
  useEffect(() => {
    if (videos.length === 0 || !videoRef.current) return;

    const videoElement = videoRef.current;
    const currentVideo = videos[currentVideoIndex];
    if (!currentVideo) return;

    let videoUrl = currentVideo.url;
    if (!videoUrl.startsWith("http") && !videoUrl.startsWith("/")) videoUrl = "/" + videoUrl;

    videoElement.src = videoUrl;

    const savedVolume = localStorage.getItem("videoVolume");
    videoElement.volume = savedVolume ? parseInt(savedVolume) / 100 : 0.7;

    videoElement.oncanplay = () => videoElement.play().catch(() => {});
    videoElement.onended = () => {
      if (videos.length > 1) setCurrentVideoIndex((prev) => (prev + 1) % videos.length);
      else if (videos.length === 1 && currentVideo.isLoop === 1) {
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

  const playDingSound = async (): Promise<void> => {
    return new Promise((resolve) => {
      // MUTE VIDEO WHEN PLAYING SOUND
      if (videoRef.current) {
        videoRef.current.muted = true;
      }

      if (!audioRef.current) {
        resolve();
        return;
      }

      audioRef.current.currentTime = 0;

      // Try to play, with fallback
      const playPromise = audioRef.current.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            // Audio is playing
          })
          .catch((err) => {
            console.warn("Audio play failed:", err);
            resolve();
          });
      }

      // Set a timeout to ensure we move forward even if audio fails
      const timeoutId = setTimeout(() => {
        resolve();
      }, 3000); // Wait max 3 seconds for audio

      // If audio ends naturally, resolve early
      const handleEnded = () => {
        clearTimeout(timeoutId);
        audioRef.current?.removeEventListener("ended", handleEnded);
        resolve();
      };

      audioRef.current.addEventListener("ended", handleEnded, { once: true });
    });
  };

  const playVoiceMessage = async (messageVoice: string): Promise<void> => {
    return new Promise((resolve) => {
      const responsiveVoice = (window as any).responsiveVoice;
      if (!responsiveVoice) {
        console.warn("ResponsiveVoice not loaded");
        resolve();
        return;
      }

      responsiveVoice.speak(messageVoice, "US English Female", {
        rate: 0.9,
        onend: () => {
          resolve();
        },
        onerror: (error: any) => {
          console.error("Speech error:", error);
          resolve();
        },
      });
    });
  };

  const playNextVoice = async () => {
    if (voiceQueueRef.current.length === 0) {
      isVoicePlayingRef.current = false;
      // UNMUTE VIDEO WHEN DONE
      if (videoRef.current) {
        const savedVolume = localStorage.getItem("videoVolume");
        videoRef.current.muted = false;
        videoRef.current.volume = savedVolume ? parseInt(savedVolume) / 100 : 0.7;
      }
      return;
    }

    const messageVoice = voiceQueueRef.current.shift() || "";
    isVoicePlayingRef.current = true;

    try {
      // Play ding sound first (and mute video)
      await playDingSound();

      // WAIT for ding to finish, then speak the message
      await playVoiceMessage(messageVoice);

      // NOW process the next voice in queue
      isVoicePlayingRef.current = false;
      playNextVoice();
    } catch (error) {
      console.error("Error in playNextVoice:", error);
      isVoicePlayingRef.current = false;
      // UNMUTE VIDEO ON ERROR
      if (videoRef.current) {
        const savedVolume = localStorage.getItem("videoVolume");
        videoRef.current.muted = false;
        videoRef.current.volume = savedVolume ? parseInt(savedVolume) / 100 : 0.7;
      }
      playNextVoice();
    }
  };

  const blinkElement = (elementId: string) => {
    const element = document.getElementById(elementId);
    if (!element) return;
    
    // Remove existing animation if present
    element.classList.remove("animate-pulse-custom");
    
    // Force reflow to restart animation
    void element.offsetWidth;
    
    // Add animation
    element.classList.add("animate-pulse-custom");
    
    // Animation lasts 5 seconds (5 blinks at 0.6s per blink)
    setTimeout(() => element.classList.remove("animate-pulse-custom"), 5000);
  };

  const setupPriorityTimer = (counterIndex: number) => {
    if (prionumberTimersRef.current[counterIndex]) clearTimeout(prionumberTimersRef.current[counterIndex]);
    prionumberTimersRef.current[counterIndex] = setTimeout(() => {
      setDisplayData((prev) => ({ ...prev, [counterIndex]: { service: "", ticket: "" } }));
    }, 120000);
  };

  const ackCalls = async (callIds: number[]) => {
    if (callIds.length === 0) return;
    try {
      await fetch("/api/queue/ack-calls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ callIds }),
      });
    } catch (err) {
      console.error("Failed to ack calls:", err);
    }
  };

  const normalize = (s: string) => s.replace(/\s/g, "").trim().toLowerCase();

  const checkCalls = useCallback(async () => {
    try {
      const res = await fetch(`/api/queue/display-calls?t=${Date.now()}`, { cache: "no-store" });
      const data = await res.json();

      if (data.status !== "success" || !data.calls) return;

      const calls = Array.isArray(data.calls) ? data.calls : [data.calls];
      const toAck: number[] = [];

      calls.forEach((call: CallData) => {
        if (announcedIdsRef.current.has(call.CallID)) return;

        const counterIndex = counters.findIndex((c) => normalize(c.counterName) === normalize(call.CounterName));
        if (counterIndex === -1) return;

        announcedIdsRef.current.add(call.CallID);
        toAck.push(call.CallID);

        const ticket = `${call.Prefix}${String(call.TicketNumber).padStart(3, "0")}`;

        setDisplayData((prev) => ({
          ...prev,
          [counterIndex]: { service: call.ServiceName, ticket },
        }));

        setupPriorityTimer(counterIndex);

        // 🔥 BLINK ALWAYS - even on first load
        blinkElement(`prionumber-${counterIndex}`);

        // 🔥 ONLY ANNOUNCE IF NOT INITIAL LOAD
        if (!isInitialLoadRef.current) {
          const messageVoice = `Ticket Number ${ticket}, at Counter ${counterIndex + 1}`;
          voiceQueueRef.current.push(messageVoice);
          if (!isVoicePlayingRef.current) playNextVoice();
        }
      });

      // 🔥 Mark all existing calls as acknowledged on first load
      if (isInitialLoadRef.current) {
        await ackCalls(toAck);
        isInitialLoadRef.current = false;
      } else {
        await ackCalls(toAck);
      }
    } catch (err) {
      console.error("Error fetching calls:", err);
    }
  }, [counters]);

  const updateDepartmentTable = useCallback(async () => {
    try {
      const res = await fetch("/api/queue/department-tickets", { cache: "no-store" });
      const data = await res.json();
      if (data.status === "success") setDepartmentTickets(data.tickets);
    } catch (err) {
      console.error("Failed to fetch department tickets:", err);
    }
  }, []);

  useEffect(() => {
    if (counters.length === 0) return;

    checkCalls();
    updateDepartmentTable();

    const callInterval = setInterval(checkCalls, 3000);
    const departmentInterval = setInterval(updateDepartmentTable, 1000);

    return () => {
      clearInterval(callInterval);
      clearInterval(departmentInterval);
    };
  }, [counters.length, checkCalls, updateDepartmentTable]);

  // DESIGN 1 - ORIGINAL RED THEME
  if (displayLayout === "design1") {
    return (
      <div className="w-screen h-screen flex flex-col bg-black overflow-hidden">
        <audio ref={audioRef} src="/sounds/callin.mp3" preload="auto" />

        <div className="bg-gradient-to-r from-red-800 via-red-700 to-red-800 px-3 py-2 shadow-2xl border-b-2 border-red-900 flex-shrink-0">
          <div className="flex justify-between items-center gap-2">
            <Image src="/assets/img/test-logo-edit.png" alt="Logo" width={60} height={30} priority className="object-contain" />
            <div className="flex-1 text-center min-w-0">
              <h1 className="text-2xl md:text-3xl font-black text-white tracking-wider drop-shadow-lg">OptiQueue</h1>
              <p className="text-white text-xs md:text-sm font-semibold opacity-90">
                MANUEL S. ENVERGA UNIVERSITY FOUNDATION - CANDELARIA INC.
              </p>
            </div>
            <div className="text-white text-right text-sm md:text-lg font-bold font-mono flex-shrink-0">{currentTime}</div>
          </div>
        </div>

        <div className="flex-1 flex gap-2 p-2 overflow-hidden">
          <div className="w-1/3 flex flex-col gap-2 overflow-hidden">
            <div className="flex-1 bg-black rounded-md shadow-xl border-3 border-red-700 overflow-hidden relative">
              <video ref={videoRef} className="w-full h-full object-contain bg-black" />
              {videos.length > 1 && (
                <div className="absolute bottom-2 right-2 bg-black/70 text-white px-3 py-1 rounded-full text-xs font-bold">
                  {currentVideoIndex + 1} / {videos.length}
                </div>
              )}
            </div>

            {Object.keys(departmentTickets).length > 0 && (
              <div className="bg-white rounded-md shadow-xl overflow-hidden flex flex-col flex-shrink-0" style={{ height: "120px" }}>
                <div className="bg-gradient-to-r from-red-700 to-red-600 px-2 py-1 flex-shrink-0">
                  <h2 className="text-xs font-black text-white uppercase">WAITING</h2>
                </div>
                <div className="grid grid-cols-3 gap-0.5 p-1.5 overflow-y-auto flex-1">
                  {Object.entries(departmentTickets).map(([dept, tickets]) => (
                    <div key={dept}>
                      <div className="bg-gradient-to-r from-red-700 to-red-600 text-white p-0.5 rounded mb-0.5 font-bold text-center text-xs">
                        {dept}
                      </div>
                      <div className="space-y-0.5">
                        {(tickets as string[]).slice(0, 2).map((ticket, idx) => (
                          <div
                            key={idx}
                            className={`p-0.5 rounded font-bold text-center text-xs ${
                              ticket === "-" ? "bg-gray-200 text-gray-400" : idx === 0 ? "bg-yellow-400 text-gray-900 font-black" : "bg-blue-200 text-blue-900"
                            }`}
                          >
                            {ticket}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="w-2/3 flex flex-col overflow-hidden">
            <div className="grid grid-cols-2 gap-2 h-full auto-rows-fr overflow-hidden">
              {counters.map((counter, index) => (
                <div key={counter.CountersID} className="bg-gradient-to-br from-white to-gray-50 rounded-md shadow-lg border-3 border-red-700 flex flex-col overflow-hidden">
                  <div className="bg-gradient-to-r from-red-700 to-red-600 px-3 py-1.5 flex-shrink-0 border-b-2 border-red-900">
                    <p className="text-white text-xs font-bold uppercase leading-tight">COUNTER</p>
                    <p className="text-3xl font-black text-white leading-none">{index + 1}</p>
                  </div>
                  <div className="px-3 py-1 bg-gray-50 border-b-2 border-gray-300 flex-shrink-0">
                    <p className="text-gray-600 text-xs font-bold uppercase leading-tight">Service</p>
                    <p className="text-sm font-bold text-gray-800 truncate h-5 flex items-center">{displayData[index]?.service || "—"}</p>
                  </div>
                  <div className="flex-1 px-3 py-2 flex flex-col items-center justify-center bg-gradient-to-b from-white to-gray-100 overflow-hidden">
                    <p className="text-red-700 text-xs font-bold uppercase leading-tight mb-1 flex-shrink-0">Now Serving</p>
                    {displayData[index]?.ticket ? (
                      <div
                        id={`prionumber-${index}`}
                        className="bg-gradient-to-br from-red-700 via-red-600 to-red-800 text-white px-3 py-2 rounded-lg text-2xl lg:text-3xl font-black tracking-widest shadow-lg w-full text-center flex items-center justify-center flex-1 min-h-0"
                      >
                        {displayData[index].ticket}
                      </div>
                    ) : (
                      <div className="text-gray-300 text-2xl font-light flex-1 flex items-center justify-center">—</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-red-900 via-red-800 to-red-900 text-white text-center py-1 border-t-2 border-red-700 flex-shrink-0">
          <div className="text-xs font-semibold">©2025 Manuel S. Enverga University Foundation - Candelaria Inc. All Rights Reserved.</div>
          <div className="text-xs opacity-85">Developers: Kim Lester L. Evangelista &amp; Ronnel F. Maala</div>
        </div>

        <style jsx>{`
          @keyframes pulse-custom {
            0%, 100% { opacity: 1; transform: scale(1); }
            50% { opacity: 0.5; transform: scale(1.08); }
          }
          .animate-pulse-custom { animation: pulse-custom 0.6s ease-in-out 5; }
        `}</style>
      </div>
    );
  }

  // DESIGN 2 - Modern Purple Theme (COMPACT)
  return (
    <div className="fixed inset-0 flex flex-col bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 overflow-hidden">
      <audio ref={audioRef} src="/sounds/callin.mp3" preload="auto" />

      {/* Header - Modern Design */}
      <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 shadow-2xl border-b-4 border-purple-400 flex-shrink-0">
        <div className="px-6 py-4 flex items-center justify-between gap-6">
          <div className="flex-shrink-0">
            <Image
              src="/assets/img/test-logo-edit.png"
              alt="Logo"
              width={60}
              height={60}
              className="rounded-lg shadow-lg"
            />
          </div>

          <div className="flex-1 text-center">
            <h1 className="text-4xl font-black text-white tracking-tighter drop-shadow-lg">OptiQueue</h1>
            <p className="text-purple-100 text-sm font-semibold mt-1">
              MANUEL S. ENVERGA UNIVERSITY FOUNDATION
            </p>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0 bg-white/10 px-4 py-2 rounded-xl backdrop-blur-sm">
            <span className="text-white font-mono font-bold text-lg">{currentTime}</span>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex gap-6 p-6 overflow-hidden">
        {/* Left Panel - Video + Waiting */}
        <div className="w-[40%] h-full flex flex-col gap-4">
          {/* Video Container */}
          <div className="flex-1 min-h-0 bg-white rounded-2xl shadow-2xl overflow-hidden border-4 border-purple-500 relative group">
            <video
              ref={videoRef}
              className="w-full h-full object-contain bg-black"
            />
            {videos.length > 1 && (
              <div className="absolute bottom-4 right-4 bg-black/80 text-white px-3 py-1 rounded-full text-sm font-bold group-hover:bg-black/90 transition">
                {currentVideoIndex + 1} / {videos.length}
              </div>
            )}
          </div>

          {/* Waiting Section */}
          {Object.keys(departmentTickets).length > 0 && (
            <div className="flex-shrink-0 bg-white rounded-2xl shadow-lg p-4 border-l-4 border-purple-500" style={{ minHeight: "200px" }}>
              <h2 className="text-center text-purple-700 font-black text-xl mb-4 uppercase tracking-wider">
                WAITING
              </h2>
              <div className="grid grid-cols-3 gap-4">
                {Object.entries(departmentTickets).map(([dept, tickets]) => (
                  <div key={dept}>
                    <div className="bg-gradient-to-r from-purple-600 to-pink-600 text-white py-2 rounded-lg font-bold text-center text-sm uppercase tracking-wider mb-3">
                      {dept}
                    </div>
                    <div className="space-y-2">
                      {(tickets as string[]).slice(0, 2).map((ticket, idx) => (
                        <div
                          key={idx}
                          className={`py-3 rounded-lg font-black text-center text-lg tracking-wider ${
                            ticket === "-"
                              ? "bg-gray-100 text-gray-400"
                              : idx === 0
                              ? "bg-yellow-400 text-gray-900 shadow-lg"
                              : "bg-blue-200 text-blue-900"
                          }`}
                        >
                          {ticket}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Panel - Counter Table (COMPACT) */}
        <div className="w-[60%] h-full bg-white rounded-2xl shadow-2xl p-2.5 flex flex-col overflow-hidden border-4 border-purple-500">
          <h2 className="text-center text-purple-700 font-black text-lg mb-2 uppercase tracking-wider flex-shrink-0">
          Service Status
          </h2>

          <div className="flex-1 overflow-y-auto pr-1">
            <div className="space-y-1">
              {counters.map((counter, index) => (
                <div
                  key={counter.CountersID}
                  className="bg-gradient-to-r from-slate-50 to-slate-100 rounded-md border-2 border-purple-300 px-2.5 py-1.5 hover:shadow-lg transition-shadow flex-shrink-0"
                >
                  <div className="grid grid-cols-3 gap-2 items-center">
                    {/* Counter Number */}
                    <div className="flex flex-col items-center justify-center">
                      <div className="text-[9px] font-bold text-purple-600 uppercase leading-tight">
                        Counter
                      </div>
                      <div className="w-9 h-9 bg-gradient-to-br from-purple-600 to-pink-600 rounded-md flex items-center justify-center shadow">
                        <span className="text-base font-black text-white">
                          {index + 1}
                        </span>
                      </div>
                    </div>

                    {/* Service Name */}
                    <div className="flex flex-col items-center justify-center px-1">
                      <div className="text-[9px] font-bold text-purple-600 uppercase leading-tight">
                        Service
                      </div>
                      <div className="w-full bg-white rounded-md px-2 py-1 border border-purple-200 text-center">
                        <p className="font-bold text-xs text-gray-800 leading-tight line-clamp-1">
                          {displayData[index]?.service || "—"}
                        </p>
                      </div>
                    </div>

                    {/* Ticket */}
                    <div className="flex flex-col items-center justify-center">
                      <div className="text-[9px] font-bold text-purple-600 uppercase leading-tight">
                        Ticket
                      </div>
                      {displayData[index]?.ticket ? (
                        <div
                          id={`prionumber-${index}`}
                          className="w-full bg-gradient-to-br from-purple-600 to-pink-600 text-white rounded-md px-2 py-1.5 text-center font-black text-lg md:text-xl tracking-widest shadow"
                        >
                          {displayData[index].ticket}
                        </div>
                      ) : (
                        <div className="w-full bg-gray-100 text-gray-300 rounded-md px-2 py-1.5 text-center font-bold text-base">
                          —
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Footer - Modern Design */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 border-t-4 border-purple-500 py-3 px-6 flex-shrink-0">
        <div className="text-center text-slate-300 text-xs space-y-1">
          <p className="font-semibold">©2025 Manuel S. Enverga University Foundation - Candelaria Inc.</p>
          <p className="text-slate-400">Developers: Kim Lester L. Evangelista & Ronnel F. Maala</p>
        </div>
      </div>

      <style jsx>{`
        @keyframes pulse-custom {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(1.05); }
        }
        .animate-pulse-custom { animation: pulse-custom 0.6s ease-in-out 5; }

        * { box-sizing: border-box; }
        html, body { width: 100%; height: 100%; margin: 0; padding: 0; overflow: hidden; }
      `}</style>
    </div>
  );
}