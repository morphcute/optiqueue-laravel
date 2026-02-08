"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users,
  CheckCircle2,
  TrendingUp,
  ArrowLeft,
  Building2,
  Menu,
  Home,
  Volume2,
  VolumeX,
  Sparkles,
  Clock,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface ServiceQueue {
  serviceId: number;
  serviceName: string;
  prefix: string;
  nowServing: string | null;
  nowServingCallId: number | null;
  waitingTickets: string[];
  totalWaiting: number;
  totalServed: number;
}

interface Department {
  departmentId: number;
  departmentName: string;
  services: ServiceQueue[];
}

interface ApiResponse {
  status: string;
  departments: Department[];
  timestamp: string;
}

declare global {
  interface Window {
    responsiveVoice?: any;
  }
}

type Theme = "light" | "dark";

export default function PublicQueuePage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedDepartmentId, setSelectedDepartmentId] =
    useState<number | null>(null);
  const [selectedServiceId, setSelectedServiceId] = useState<number | null>(
    null,
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);

  const [audioEnabled, setAudioEnabled] = useState(false);
  const [responsiveVoiceLoaded, setResponsiveVoiceLoaded] = useState(false);
  const [showWelcomeScreen, setShowWelcomeScreen] = useState(true);

  const [theme, setTheme] = useState<Theme>("light");
  const [currentTime, setCurrentTime] = useState<string>("");

  const lastAnnouncedCallIds = useRef<Map<number, number>>(new Map());
  const isInitialAnnouncement = useRef<boolean>(false);
  const voiceQueueRef = useRef<string[]>([]);
  const isVoicePlayingRef = useRef(false);
  const audioInitializedRef = useRef(false);
  const audioContextRef = useRef<AudioContext | null>(null);

  const ITEMS_PER_PAGE = 10;

  const selectedDepartment =
    departments.find((d) => d.departmentId === selectedDepartmentId) || null;

  const selectedService =
    selectedDepartment?.services.find(
      (s) => s.serviceId === selectedServiceId,
    ) || null;

  // CLOCK
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString("en-US", {
          hour: "numeric",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
          
        }),
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // THEME SETUP
  useEffect(() => {
    if (typeof window === "undefined") return;

    const stored = window.localStorage.getItem("optiqueue-theme") as
      | Theme
      | null;

    if (stored === "light" || stored === "dark") {
      setTheme(stored);
      if (stored === "dark") {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
      return;
    }

    const prefersDark =
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;

    const initial: Theme = prefersDark ? "dark" : "light";
    setTheme(initial);
    if (initial === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, []);

  const toggleTheme = () => {
    const next: Theme = theme === "light" ? "dark" : "light";
    setTheme(next);
    if (next === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
    if (typeof window !== "undefined") {
      window.localStorage.setItem("optiqueue-theme", next);
    }
  };

  // Load ResponsiveVoice script once
  useEffect(() => {
    if (window.responsiveVoice) {
      setResponsiveVoiceLoaded(true);
      return;
    }

    const script = document.createElement("script");
    script.src =
      "https://code.responsivevoice.org/responsivevoice.js?key=z39BXOJ0";
    script.async = true;

    script.onload = () => setResponsiveVoiceLoaded(true);
    script.onerror = () => console.error("Failed to load ResponsiveVoice");

    document.body.appendChild(script);

    return () => {
      if (document.body.contains(script)) document.body.removeChild(script);
    };
  }, []);

  const playVoiceMessage = useCallback(async (messageVoice: string) => {
    return new Promise<void>((resolve) => {
      const rv = window.responsiveVoice;
      if (!rv) return resolve();

      rv.speak(messageVoice, "US English Female", {
        rate: 0.9,
        volume: 1,
        onend: resolve,
        onerror: () => resolve(),
      });
    });
  }, []);

  const playNextVoice = useCallback(async () => {
    if (isVoicePlayingRef.current) return;

    const next = voiceQueueRef.current.shift();
    if (!next) return;

    isVoicePlayingRef.current = true;
    try {
      await playVoiceMessage(next);
    } finally {
      isVoicePlayingRef.current = false;
      if (voiceQueueRef.current.length > 0) playNextVoice();
    }
  }, [playVoiceMessage]);

  const initializeAudioFromUserGesture = useCallback(() => {
    if (!responsiveVoiceLoaded) {
      alert("Audio library is still loading. Please try again in a moment.");
      return false;
    }

    // Android/iOS Chrome fix: Create and resume an AudioContext
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext ||
          (window as any).webkitAudioContext)();
      }
      if (audioContextRef.current.state === "suspended") {
        audioContextRef.current.resume();
      }
      // Play a silent buffer to fully unlock audio on some Android devices
      const buffer = audioContextRef.current.createBuffer(1, 1, 22050);
      const source = audioContextRef.current.createBufferSource();
      source.buffer = buffer;
      source.connect(audioContextRef.current.destination);
      source.start(0);
    } catch (e) {
      console.error("AudioContext unlock failed:", e);
    }

    const rv = window.responsiveVoice;
    if (!rv) {
      alert("Audio system not available. Please refresh the page.");
      return false;
    }

    rv.enableWindowClickHook?.();
    rv.clickEvent?.();

    if (audioInitializedRef.current) {
      setAudioEnabled(true);
      return true;
    }

    try {
      audioInitializedRef.current = true;
      setAudioEnabled(true);

      rv.speak("Audio enabled", "US English Female", {
        volume: 1,
        rate: 1,
        onerror: () => {
          audioInitializedRef.current = false;
          setAudioEnabled(false);
        },
      });

      return true;
    } catch {
      audioInitializedRef.current = false;
      setAudioEnabled(false);
      return false;
    }
  }, [responsiveVoiceLoaded]);

  // Announcements when department is selected + audio enabled
  useEffect(() => {
    if (!selectedDepartment || !audioEnabled || !audioInitializedRef.current)
      return;
    const rv = window.responsiveVoice;
    if (!rv) return;

    const servicesWithTickets = selectedDepartment.services.filter(
      (s) => s.nowServing !== null && s.nowServingCallId !== null,
    );
    if (servicesWithTickets.length === 0) return;

    if (!isInitialAnnouncement.current) {
      isInitialAnnouncement.current = true;

      servicesWithTickets.forEach((service) => {
        if (service.nowServing && service.nowServingCallId) {
          const announcement = `Now serving ticket ${service.nowServing} at ${service.serviceName}`;
          lastAnnouncedCallIds.current.set(
            service.serviceId,
            service.nowServingCallId,
          );
          voiceQueueRef.current.push(announcement);
        }
      });

      playNextVoice();
      return;
    }

    servicesWithTickets.forEach((service) => {
      if (!service.nowServing || !service.nowServingCallId) return;

      const lastCallId = lastAnnouncedCallIds.current.get(service.serviceId);
      if (lastCallId !== service.nowServingCallId) {
        const announcement = `Now serving ticket ${service.nowServing} at ${service.serviceName}`;
        lastAnnouncedCallIds.current.set(
          service.serviceId,
          service.nowServingCallId,
        );
        voiceQueueRef.current.push(announcement);
      }
    });

    playNextVoice();
  }, [selectedDepartment, audioEnabled, playNextVoice]);

  // SSE: single connection for public queue status (replaces polling)
  useEffect(() => {
    const es = new EventSource("/api/queue/public-status/sse");
    es.addEventListener("status", (e: MessageEvent) => {
      try {
        const data: ApiResponse = JSON.parse(e.data);
        if (data.status === "success" && data.departments)
          setDepartments(data.departments);
      } catch (error) {
        console.error("Failed to parse public-status SSE", error);
      } finally {
        setLoading(false);
      }
    });
    es.onerror = () => {
      setLoading(false);
      es.close();
    };
    return () => es.close();
  }, []);

  const resetAnnouncements = () => {
    lastAnnouncedCallIds.current.clear();
    isInitialAnnouncement.current = false;
    voiceQueueRef.current = [];
    isVoicePlayingRef.current = false;
  };

  const handleDepartmentSelect = (deptId: number) => {
    setSelectedDepartmentId(deptId);
    setSelectedServiceId(null);
    setCurrentPage(1);
    setMenuOpen(false);
    resetAnnouncements();
  };

  const handleServiceSelect = (serviceId: number) => {
    setSelectedServiceId(serviceId);
    setCurrentPage(1);
  };

  const handleBack = () => {
    if (selectedServiceId) {
      setSelectedServiceId(null);
      setCurrentPage(1);
    } else {
      setSelectedDepartmentId(null);
      resetAnnouncements();
    }
  };

  const handleAudioToggle = () => {
    if (!responsiveVoiceLoaded) return;

    if (!audioEnabled) {
      initializeAudioFromUserGesture();
    } else {
      setAudioEnabled(false);
      try {
        window.responsiveVoice?.cancel?.();
      } catch {}
    }
  };

  const handleEnterSite = useCallback(
    (enableAudio: boolean) => {
      if (enableAudio) initializeAudioFromUserGesture();
      setShowWelcomeScreen(false);
    },
    [initializeAudioFromUserGesture],
  );

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4 dark:bg-gradient-to-br dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-indigo-600 dark:border-slate-800 dark:border-t-indigo-400" />
          <p className="text-base text-slate-600 dark:text-slate-400">
            Loading queue status...
          </p>
        </div>
      </div>
    );
  }

  // Pagination Logic
  const totalPages = selectedService
    ? Math.ceil(selectedService.waitingTickets.length / ITEMS_PER_PAGE)
    : 0;

  const currentTickets = selectedService
    ? selectedService.waitingTickets.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE,
      )
    : [];

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-gradient-to-br dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950 dark:text-slate-50">
      {/* Welcome overlay */}
      {showWelcomeScreen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/95 p-6 backdrop-blur-md dark:bg-slate-950/95">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-8 text-center">
              <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-purple-600">
                <Sparkles className="h-10 w-10 text-white" />
              </div>
              <h1 className="mb-2 text-2xl font-bold text-slate-900 dark:text-slate-100">
                OptiQueue Display
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Manuel S. Enverga University Foundation
              </p>
            </div>

            <div className="mb-8 space-y-4">
              <div className="rounded-2xl border border-indigo-100 bg-indigo-50 p-4 dark:border-indigo-900/40 dark:bg-indigo-950/40">
                <div className="flex items-start gap-3">
                  <Volume2 className="mt-0.5 h-6 w-6 flex-shrink-0 text-indigo-600 dark:text-indigo-400" />
                  <div>
                    <h3 className="mb-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                      Audio Announcements
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      Enable audio to hear real-time ticket updates
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 dark:border-emerald-900/40 dark:bg-emerald-950/40">
                <div className="flex items-start gap-3">
                  <TrendingUp className="mt-0.5 h-6 w-6 flex-shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <div>
                    <h3 className="mb-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                      Live Updates
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      Queue status updates automatically every 3 seconds
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <button
                onClick={() => handleEnterSite(true)}
                disabled={!responsiveVoiceLoaded}
                type="button"
                className="w-full touch-manipulation rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 py-4 text-lg font-bold text-white shadow-lg transition-all hover:from-indigo-600 hover:to-purple-700 active:from-indigo-700 active:to-purple-800 disabled:cursor-not-allowed disabled:from-slate-300 disabled:to-slate-300 dark:disabled:from-slate-700 dark:disabled:to-slate-700"
                style={{ WebkitTapHighlightColor: "transparent" }}
              >
                {responsiveVoiceLoaded ? (
                  <>
                    <Volume2 className="-mt-1 mr-2 inline-block h-5 w-5" />
                    Enable Audio & Continue
                  </>
                ) : (
                  "Loading Audio Library..."
                )}
              </button>

              <button
                onClick={() => handleEnterSite(false)}
                type="button"
                className="w-full touch-manipulation rounded-xl bg-slate-100 py-3 font-semibold text-slate-700 transition-all hover:bg-slate-200 active:bg-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:active:bg-slate-600"
                style={{ WebkitTapHighlightColor: "transparent" }}
              >
                Continue Without Audio
              </button>
            </div>

            <p className="mt-6 text-center text-xs text-slate-500 dark:text-slate-500">
              Audio requires permission on mobile devices
            </p>
          </div>
        </div>
      )}

      {/* HEADER */}
      <header className="relative border-b border-slate-200/80 bg-white/90 backdrop-blur-sm dark:border-slate-800/80 dark:bg-slate-950/95">
        <div className="mx-auto max-w-md px-4 py-2 lg:max-w-7xl">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              {selectedDepartment ? (
                <button
                  onClick={handleBack}
                  className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
              ) : (
                <button
                  onClick={() => setMenuOpen((v) => !v)}
                  className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                >
                  <Menu className="h-4 w-4" />
                </button>
              )}

              <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-purple-600">
                <Sparkles className="h-4 w-4 text-white" />
              </div>

              <div className="min-w-0 flex-1">
                <h1 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-50">
                  {selectedService
                    ? selectedService.serviceName
                    : selectedDepartment
                      ? selectedDepartment.departmentName
                      : "Queue Display"}
                </h1>
                <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                  Manuel S. Enverga University Foundation
                </p>
              </div>
            </div>

            {/* CLOCK DISPLAY */}
            <div className="hidden items-center gap-2 rounded-xl bg-slate-100 px-3 py-1.5 lg:flex dark:bg-slate-800">
              <Clock className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <span className="font-mono text-sm font-bold text-slate-700 dark:text-slate-200">
                {currentTime}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {/* Theme toggle */}
              <button
                type="button"
                onClick={toggleTheme}
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-2.5 py-1.5 text-[10px] font-semibold text-slate-700 transition hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <span className="h-3.5 w-3.5 rounded-full bg-gradient-to-br from-yellow-300 to-amber-400 dark:from-slate-400 dark:to-slate-200" />
                <span className="hidden sm:inline">
                  {theme === "light" ? "Light" : "Dark"}
                </span>
              </button>

              {/* Audio toggle */}
              <button
                onClick={handleAudioToggle}
                type="button"
                className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[10px] font-semibold transition ${
                  audioEnabled
                    ? "border-emerald-300 bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:border-emerald-500 dark:bg-emerald-700/40 dark:text-emerald-100 dark:hover:bg-emerald-600/60"
                    : "border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                }`}
              >
                {audioEnabled ? (
                  <>
                    <Volume2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Audio ON</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Audio OFF</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {menuOpen && !selectedDepartment && (
          <div className="absolute left-0 right-0 top-full z-50 border-b border-slate-200 bg-white/90 backdrop-blur-sm shadow-lg dark:border-slate-800 dark:bg-slate-950/95">
            <div className="mx-auto max-w-md px-4 py-2 lg:max-w-7xl">
              <a
                href="/student/dashboard"
                className="flex w-full items-center gap-3 rounded-xl bg-white px-4 py-3 text-left text-sm text-slate-800 shadow-sm transition hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                <Home className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <div>
                  <p className="font-semibold">Student Dashboard</p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    Return to student dashboard
                  </p>
                </div>
              </a>
            </div>
          </div>
        )}
      </header>

      {/* MAIN */}
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-md px-4 py-4 lg:max-w-7xl lg:px-8 lg:py-8">
          {departments.length === 0 ? (
            <div className="py-16 text-center">
              <Users className="mx-auto mb-3 h-12 w-12 text-slate-400 lg:h-16 lg:w-16 dark:text-slate-600" />
              <p className="text-base text-slate-500 lg:text-xl dark:text-slate-400">
                No departments available
              </p>
            </div>
          ) : !selectedDepartment ? (
            <div>
              <div className="mb-5 text-center lg:mb-8">
                <h2 className="mb-1 text-xl font-bold text-slate-900 lg:mb-2 lg:text-4xl dark:text-slate-100">
                  Select a Department
                </h2>
                <p className="text-xs text-slate-600 lg:text-base dark:text-slate-400">
                  Choose a department to view its queue status
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2 lg:gap-6 xl:grid-cols-3">
                {departments.map((dept) => {
                  const totalWaiting = dept.services.reduce(
                    (sum, s) => sum + s.totalWaiting,
                    0,
                  );
                  const totalServed = dept.services.reduce(
                    (sum, s) => sum + s.totalServed,
                    0,
                  );

                  return (
                    <button
                      key={dept.departmentId}
                      onClick={() => handleDepartmentSelect(dept.departmentId)}
                      className="w-full rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition-all hover:border-indigo-300 hover:shadow-md lg:rounded-3xl lg:p-6 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
                      type="button"
                    >
                      <div className="mb-3 flex items-start gap-3 lg:mb-4 lg:gap-4">
                        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 lg:h-14 lg:w-14 dark:border-indigo-900/40 dark:bg-indigo-950/40">
                          <Building2 className="h-5 w-5 text-indigo-600 lg:h-7 lg:w-7 dark:text-indigo-400" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3 className="mb-0.5 text-base font-bold text-slate-900 lg:mb-1 lg:text-2xl dark:text-slate-100">
                            {dept.departmentName}
                          </h3>
                          <p className="text-[10px] text-slate-500 lg:text-sm dark:text-slate-400">
                            {dept.services.length}{" "}
                            {dept.services.length === 1
                              ? "Service"
                              : "Services"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t border-slate-200 pt-3 lg:pt-4 dark:border-slate-800">
                        <div className="flex items-center gap-1.5 text-emerald-600 lg:gap-2 dark:text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5 lg:h-5 lg:w-5" />
                          <span className="text-xs font-semibold lg:text-base">
                            {totalServed} Served
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-amber-600 lg:gap-2 dark:text-amber-400">
                          <Users className="h-3.5 w-3.5 lg:h-5 lg:w-5" />
                          <span className="text-xs font-semibold lg:text-base">
                            {totalWaiting} Waiting
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : !selectedService ? (
            <div>
              <div className="mb-4 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm lg:mb-6 lg:rounded-3xl lg:px-6 lg:py-5 dark:border-slate-800 dark:bg-slate-900">
                <p className="mb-0.5 text-[10px] text-slate-500 lg:mb-1 lg:text-xs dark:text-slate-400">
                  Viewing Department
                </p>
                <h2 className="mb-2 text-lg font-bold text-slate-900 lg:mb-3 lg:text-3xl dark:text-slate-100">
                  {selectedDepartment.departmentName}
                </h2>

                <div className="flex items-center gap-3 text-xs lg:gap-5 lg:text-base">
                  <div className="flex items-center gap-1.5 text-emerald-600 lg:gap-2 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5 lg:h-5 lg:w-5" />
                    <span className="font-semibold">
                      {selectedDepartment.services.reduce(
                        (sum, s) => sum + s.totalServed,
                        0,
                      )}{" "}
                      Served
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-amber-600 lg:gap-2 dark:text-amber-400">
                    <Users className="h-3.5 w-3.5 lg:h-5 lg:w-5" />
                    <span className="font-semibold">
                      {selectedDepartment.services.reduce(
                        (sum, s) => sum + s.totalWaiting,
                        0,
                      )}{" "}
                      Waiting
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-6 xl:grid-cols-3">
                {selectedDepartment.services.map((service) => (
                  <button
                    key={service.serviceId}
                    onClick={() => handleServiceSelect(service.serviceId)}
                    className="w-full rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition-all hover:border-indigo-300 hover:shadow-md lg:rounded-3xl lg:p-6 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
                    type="button"
                  >
                    <div className="mb-3 border-b border-slate-200 pb-3 lg:mb-4 lg:pb-4 dark:border-slate-800">
                      <h3 className="mb-2 text-base font-bold text-slate-900 lg:text-xl dark:text-slate-100">
                        {service.serviceName}
                      </h3>

                      <div className="flex items-center gap-3 text-[10px] lg:gap-4 lg:text-sm">
                        <span className="flex items-center gap-1 text-emerald-600 lg:gap-1.5 dark:text-emerald-400">
                          <CheckCircle2 className="h-3 w-3 lg:h-4 lg:w-4" />
                          Served: {service.totalServed}
                        </span>
                        <span className="flex items-center gap-1 text-amber-600 lg:gap-1.5 dark:text-amber-400">
                          <Users className="h-3 w-3 lg:h-4 lg:w-4" />
                          Waiting: {service.totalWaiting}
                        </span>
                      </div>
                    </div>

                    <div className="mb-3 lg:mb-4">
                      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 lg:mb-2 lg:text-xs dark:text-slate-500">
                        Now Serving
                      </p>
                      <AnimatePresence mode="wait">
                        {service.nowServing ? (
                          <motion.div
                            key={service.nowServing}
                            initial={{ scale: 0.8, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.8, opacity: 0 }}
                            transition={{
                              type: "spring",
                              stiffness: 300,
                              damping: 20,
                            }}
                            className="rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 px-3 py-2.5 text-center shadow-lg shadow-emerald-500/20 lg:rounded-2xl lg:px-4 lg:py-4"
                          >
                            <p className="text-2xl font-black tracking-wider text-white lg:text-4xl">
                              {service.nowServing}
                            </p>
                          </motion.div>
                        ) : (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-center lg:rounded-2xl lg:px-4 lg:py-3 dark:border-slate-800 dark:bg-slate-900"
                          >
                            <p className="text-xs font-medium text-slate-500 lg:text-sm dark:text-slate-500">
                              No one being served
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    <div>
                      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 lg:mb-2 lg:text-xs dark:text-slate-500">
                        Next in Queue
                      </p>
                      {service.waitingTickets.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5 lg:gap-2">
                          {service.waitingTickets
                            .slice(0, 6)
                            .map((ticket, idx) => (
                              <span
                                key={`${service.serviceId}-${ticket}-${idx}`}
                                className={`rounded-lg px-2.5 py-1 text-xs font-bold lg:rounded-xl lg:px-3 lg:py-1.5 lg:text-sm ${
                                  idx === 0
                                    ? "border border-amber-200 bg-amber-100 text-amber-700 shadow-sm ring-2 ring-amber-500/20 dark:border-amber-900/40 dark:bg-amber-950/40 dark:text-amber-300"
                                    : "border border-slate-200 bg-slate-100 text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                                }`}
                              >
                                {ticket}
                              </span>
                            ))}
                          {service.waitingTickets.length > 6 && (
                            <span className="rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-500 lg:rounded-xl lg:px-3 lg:py-1.5 lg:text-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                              +{service.waitingTickets.length - 6}
                            </span>
                          )}
                        </div>
                      ) : (
                        <p className="py-1.5 text-xs text-slate-500 lg:py-2 lg:text-sm dark:text-slate-500">
                          No tickets waiting
                        </p>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* SERVICE DETAIL VIEW */
            <div className="space-y-6 lg:space-y-8">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:rounded-3xl lg:p-8 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900 lg:text-4xl dark:text-slate-100">
                      {selectedService.serviceName}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500 lg:text-base dark:text-slate-400">
                      Detailed queue status and ticket list
                    </p>
                  </div>
                  <div className="flex gap-4">
                    <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-5 w-5 lg:h-6 lg:w-6" />
                      <div className="text-sm lg:text-base">
                        <p className="font-bold">{selectedService.totalServed}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-500">
                          Served
                        </p>
                      </div>
                    </div>
                    <div className="h-10 w-px bg-slate-200 dark:bg-slate-800" />
                    <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                      <Users className="h-5 w-5 lg:h-6 lg:w-6" />
                      <div className="text-sm lg:text-base">
                        <p className="font-bold">
                          {selectedService.totalWaiting}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-500">
                          Waiting
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                {/* NOW SERVING - LARGE */}
                <div className="flex flex-col rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-white p-6 shadow-sm lg:rounded-3xl lg:p-8 dark:border-indigo-900/40 dark:from-indigo-950/20 dark:to-slate-900">
                  <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-indigo-600 lg:text-base dark:text-indigo-400">
                    Now Serving
                  </h3>
                  <div className="flex flex-1 items-center justify-center py-4">
                    <AnimatePresence mode="wait">
                      {selectedService.nowServing ? (
                        <motion.div
                          key={selectedService.nowServing}
                          initial={{ scale: 0.8, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.8, opacity: 0 }}
                          className="w-full text-center"
                        >
                          <div className="mx-auto inline-block rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-700 px-8 py-6 shadow-xl shadow-indigo-500/20 lg:rounded-3xl lg:px-12 lg:py-10">
                            <p className="text-5xl font-black tracking-widest text-white lg:text-7xl">
                              {selectedService.nowServing}
                            </p>
                          </div>
                          <p className="mt-4 animate-pulse text-sm font-medium text-indigo-600 dark:text-indigo-400">
                            Please proceed to the counter
                          </p>
                        </motion.div>
                      ) : (
                        <div className="text-center">
                          <p className="text-lg font-medium text-slate-400 dark:text-slate-500">
                            Waiting for next ticket...
                          </p>
                        </div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>

                {/* WAITING LIST */}
                <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:rounded-3xl lg:p-8 dark:border-slate-800 dark:bg-slate-900">
                  <h3 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-500 lg:text-base dark:text-slate-500">
                    Waiting List
                  </h3>

                  {currentTickets.length > 0 ? (
                    <div className="flex-1">
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:gap-4">
                        {currentTickets.map((ticket, idx) => (
                          <div
                            key={ticket}
                            className={`flex items-center justify-between rounded-xl border px-4 py-3 ${
                              idx === 0 && currentPage === 1
                                ? "border-amber-200 bg-amber-50 dark:border-amber-900/40 dark:bg-amber-950/20"
                                : "border-slate-100 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/50"
                            }`}
                          >
                            <span
                              className={`text-lg font-bold ${
                                idx === 0 && currentPage === 1
                                  ? "text-amber-700 dark:text-amber-400"
                                  : "text-slate-700 dark:text-slate-300"
                              }`}
                            >
                              {ticket}
                            </span>
                            {idx === 0 && currentPage === 1 && (
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-700 dark:bg-amber-900/40 dark:text-amber-400">
                                Next
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-1 items-center justify-center py-12 text-center">
                      <div>
                        <Users className="mx-auto mb-3 h-10 w-10 text-slate-300 dark:text-slate-700" />
                        <p className="text-slate-500 dark:text-slate-400">
                          No tickets in queue
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Pagination */}
                  {totalPages > 1 && (
                    <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
                      <button
                        onClick={() =>
                          setCurrentPage((p) => Math.max(1, p - 1))
                        }
                        disabled={currentPage === 1}
                        className="flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                      >
                        <ChevronLeft className="h-5 w-5" />
                      </button>
                      <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                        Page {currentPage} of {totalPages}
                      </span>
                      <button
                        onClick={() =>
                          setCurrentPage((p) => Math.min(totalPages, p + 1))
                        }
                        disabled={currentPage === totalPages}
                        className="flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                      >
                        <ChevronRight className="h-5 w-5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="mt-5 text-center lg:mt-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-[11px] text-slate-600 shadow-sm lg:px-6 lg:py-3 lg:text-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              <TrendingUp className="h-3.5 w-3.5 text-indigo-600 lg:h-4 lg:w-4 dark:text-indigo-400" />
              <span>Updates every 3 seconds</span>
            </div>
          </div>
        </div>
      </main>

      {/* FOOTER */}
      <footer className="mt-auto border-t border-slate-200/80 bg-white/80 backdrop-blur-sm dark:border-slate-800/80 dark:bg-slate-900/80">
        <div className="mx-auto max-w-md px-4 py-4 text-center lg:max-w-7xl lg:px-8 lg:py-6">
          <div className="mb-2 lg:mb-3">
            <h3 className="mb-0.5 text-sm font-bold text-indigo-600 lg:mb-1 lg:text-lg dark:text-indigo-400">
              OptiQueue
            </h3>
          </div>
          <div className="border-t border-slate-200 pt-2 lg:pt-3 dark:border-slate-800">
            <p className="text-[9px] text-slate-500 lg:text-xs dark:text-slate-500">
              Devs:{" "}
              <span className="font-semibold text-slate-700 dark:text-slate-400">
                Kim Lester Lubi Evangelista
              </span>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
