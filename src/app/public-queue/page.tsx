"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import {
  Clock,
  Users,
  CheckCircle2,
  TrendingUp,
  ArrowLeft,
  Building2,
  Menu,
  Home,
  Volume2,
  VolumeX,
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

export default function PublicQueuePage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState<string>("");
  const [menuOpen, setMenuOpen] = useState(false);

  const [audioEnabled, setAudioEnabled] = useState(false);
  const [responsiveVoiceLoaded, setResponsiveVoiceLoaded] = useState(false);
  const [showWelcomeScreen, setShowWelcomeScreen] = useState(true);

  const lastAnnouncedCallIds = useRef<Map<number, number>>(new Map());
  const isInitialAnnouncement = useRef<boolean>(false);
  const voiceQueueRef = useRef<string[]>([]);
  const isVoicePlayingRef = useRef(false);
  const audioInitializedRef = useRef(false);

  const selectedDepartment =
    departments.find((d) => d.departmentId === selectedDepartmentId) || null;

  // Load ResponsiveVoice script once
  useEffect(() => {
    if (window.responsiveVoice) {
      setResponsiveVoiceLoaded(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://code.responsivevoice.org/responsivevoice.js?key=z39BXOJ0";
    script.async = true;

    script.onload = () => setResponsiveVoiceLoaded(true);
    script.onerror = () => console.error("Failed to load ResponsiveVoice");

    document.body.appendChild(script);

    return () => {
      if (document.body.contains(script)) document.body.removeChild(script);
    };
  }, []);

  const playVoiceMessage = useCallback(async (messageVoice: string): Promise<void> => {
    return new Promise((resolve) => {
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

  // MUST be called from a user click/tap
  const initializeAudioFromUserGesture = useCallback(() => {
    if (!responsiveVoiceLoaded) {
      alert("Audio library is still loading. Please try again in a moment.");
      return false;
    }

    const rv = window.responsiveVoice;
    if (!rv) {
      alert("Audio system not available. Please refresh the page.");
      return false;
    }

    // Mark that a real user interaction happened (ResponsiveVoice internal gate)
    // clickEvent/enableWindowClickHook exist in the library. [attached_file:1]
    rv.enableWindowClickHook?.();
    rv.clickEvent?.();

    // If already initialized, just enable
    if (audioInitializedRef.current) {
      setAudioEnabled(true);
      return true;
    }

    try {
      audioInitializedRef.current = true;
      setAudioEnabled(true);

      // Prime speak during user gesture (important on mobile)
      rv.speak("Audio enabled", "US English Female", {
        volume: 1,
        rate: 1,
        onerror: () => {
          audioInitializedRef.current = false;
          setAudioEnabled(false);
        },
      });

      return true;
    } catch (e) {
      audioInitializedRef.current = false;
      setAudioEnabled(false);
      return false;
    }
  }, [responsiveVoiceLoaded]);

  // Announcements when department is selected + audio enabled
  useEffect(() => {
    if (!selectedDepartment || !audioEnabled || !audioInitializedRef.current) return;
    const rv = window.responsiveVoice;
    if (!rv) return;

    const servicesWithTickets = selectedDepartment.services.filter(
      (s) => s.nowServing !== null && s.nowServingCallId !== null
    );
    if (servicesWithTickets.length === 0) return;

    if (!isInitialAnnouncement.current) {
      isInitialAnnouncement.current = true;

      servicesWithTickets.forEach((service) => {
        if (service.nowServing && service.nowServingCallId) {
          const announcement = `Now serving ticket ${service.nowServing} at ${service.serviceName}`;
          lastAnnouncedCallIds.current.set(service.serviceId, service.nowServingCallId);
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
        lastAnnouncedCallIds.current.set(service.serviceId, service.nowServingCallId);
        voiceQueueRef.current.push(announcement);
      }
    });

    playNextVoice();
  }, [selectedDepartment, audioEnabled, playNextVoice]);

  const fetchQueueData = useCallback(async () => {
    try {
      const res = await fetch("/api/queue/public-status", { cache: "no-store" });
      const data: ApiResponse = await res.json();
      if (data.status === "success") setDepartments(data.departments);
    } catch (error) {
      console.error("Failed to fetch queue data:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Poll every 3s
  useEffect(() => {
    fetchQueueData();
    const interval = setInterval(fetchQueueData, 3000);
    return () => clearInterval(interval);
  }, [fetchQueueData]);

  // Clock
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        })
      );
    };

    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  const resetAnnouncements = () => {
    lastAnnouncedCallIds.current.clear();
    isInitialAnnouncement.current = false;
    voiceQueueRef.current = [];
    isVoicePlayingRef.current = false;
  };

  const handleDepartmentSelect = (deptId: number) => {
    setSelectedDepartmentId(deptId);
    setMenuOpen(false);
    resetAnnouncements();
  };

  const handleBack = () => {
    setSelectedDepartmentId(null);
    resetAnnouncements();
  };

  const handleHomeClick = () => {
    setSelectedDepartmentId(null);
    setMenuOpen(false);
    resetAnnouncements();
  };

  const handleAudioToggle = () => {
    if (!responsiveVoiceLoaded) return;

    if (!audioEnabled) {
      initializeAudioFromUserGesture(); // header click is a user gesture
    } else {
      setAudioEnabled(false);
      try {
        window.responsiveVoice?.cancel?.();
      } catch {}
    }
  };

  const handleEnterSite = useCallback(
    (enableAudio: boolean) => {
      // IMPORTANT: if enabling audio, do it BEFORE hiding overlay (still inside the click)
      if (enableAudio) initializeAudioFromUserGesture();
      setShowWelcomeScreen(false);
    },
    [initializeAudioFromUserGesture]
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-950 flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-full border-4 border-slate-700 border-t-cyan-400 animate-spin" />
          <p className="text-slate-400 text-base">Loading queue status...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-blue-950 to-slate-950 text-slate-50 flex flex-col">
      {showWelcomeScreen && (
        <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-md z-[100] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-slate-900/90 border border-slate-700/50 rounded-2xl p-8 shadow-2xl">
            <div className="text-center mb-8">
              <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
                <span className="font-bold text-white text-4xl">M</span>
              </div>
              <h1 className="text-2xl font-bold text-slate-100 mb-2">OptiQueue</h1>
              <p className="text-sm text-slate-400">Manuel S. Enverga University</p>
            </div>

            <div className="space-y-4 mb-8">
              <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <Volume2 className="w-6 h-6 text-cyan-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-base font-semibold text-slate-100 mb-1">
                      Audio Announcements
                    </h3>
                    <p className="text-sm text-slate-400">
                      Enable audio to hear real-time ticket updates and announcements
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-slate-800/50 border border-slate-700/50 rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <TrendingUp className="w-6 h-6 text-emerald-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-base font-semibold text-slate-100 mb-1">Live Updates</h3>
                    <p className="text-sm text-slate-400">
                      Queue status updates automatically every 3 seconds
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              {/* IMPORTANT FIX: onClick only; no onTouchEnd; no preventDefault */}
              <button
                onClick={() => handleEnterSite(true)}
                disabled={!responsiveVoiceLoaded}
                type="button"
                className="w-full py-4 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 active:from-cyan-700 active:to-blue-800 disabled:from-slate-700 disabled:to-slate-700 text-white font-bold text-lg rounded-xl transition-all shadow-lg disabled:cursor-not-allowed touch-manipulation"
                style={{ WebkitTapHighlightColor: "transparent" }}
              >
                {responsiveVoiceLoaded ? (
                  <>
                    <Volume2 className="w-5 h-5 inline-block mr-2 -mt-1" />
                    Enable Audio & Continue
                  </>
                ) : (
                  "Loading Audio Library..."
                )}
              </button>

              <button
                onClick={() => handleEnterSite(false)}
                type="button"
                className="w-full py-3 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-slate-300 font-semibold rounded-xl transition-all touch-manipulation"
                style={{ WebkitTapHighlightColor: "transparent" }}
              >
                Continue Without Audio
              </button>
            </div>

            <p className="text-xs text-slate-500 text-center mt-6">
              Audio requires permission on mobile devices
            </p>
          </div>
        </div>
      )}

      <header className="bg-slate-900/90 border-b border-slate-700/50 backdrop-blur-sm relative">
        <div className="max-w-md mx-auto px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              {selectedDepartment ? (
                <button
                  onClick={handleBack}
                  className="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              ) : (
                <button
                  onClick={() => setMenuOpen((v) => !v)}
                  className="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors"
                >
                  <Menu className="w-4 h-4" />
                </button>
              )}

              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center flex-shrink-0">
                <span className="font-bold text-white text-lg">M</span>
              </div>

              <div className="min-w-0 flex-1">
                <h1 className="text-sm font-bold text-slate-100 truncate">
                  {selectedDepartment ? selectedDepartment.departmentName : "Queue Status"}
                </h1>
                <p className="text-[10px] text-slate-400 truncate">Manuel S. Enverga University</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleAudioToggle}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg transition-all ${
                  audioEnabled
                    ? "bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40"
                    : "bg-slate-700/40 hover:bg-slate-700/60 border border-slate-600/40"
                }`}
                type="button"
              >
                {audioEnabled ? (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-[10px] font-semibold text-emerald-400 hidden sm:inline">
                      ON
                    </span>
                  </>
                ) : (
                  <>
                    <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                    <span className="text-[10px] font-semibold text-slate-400 hidden sm:inline">
                      OFF
                    </span>
                  </>
                )}
              </button>

              <div className="flex items-center gap-1.5 bg-slate-800/70 px-2.5 py-1.5 rounded-lg flex-shrink-0">
                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                <span className="font-mono text-[11px] font-semibold text-slate-200">
                  {currentTime}
                </span>
              </div>
            </div>
          </div>
        </div>

        {menuOpen && !selectedDepartment && (
          <div className="absolute top-full left-0 right-0 bg-slate-900/95 border-b border-slate-700/50 backdrop-blur-sm shadow-lg z-50">
            <div className="max-w-md mx-auto px-4 py-2">
              <button
                onClick={handleHomeClick}
                className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-800/70 rounded-lg transition-colors text-left"
                type="button"
              >
                <Home className="w-4 h-4 text-cyan-400" />
                <div>
                  <p className="text-sm font-semibold text-slate-100">Home</p>
                  <p className="text-[10px] text-slate-400">Return to department list</p>
                </div>
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 overflow-y-auto">
        <div className="max-w-md lg:max-w-7xl mx-auto px-4 lg:px-8 py-4 lg:py-8">
          {departments.length === 0 ? (
            <div className="text-center py-16">
              <Users className="w-12 h-12 lg:w-16 lg:h-16 text-slate-600 mx-auto mb-3" />
              <p className="text-base lg:text-xl text-slate-400">No departments available</p>
            </div>
          ) : !selectedDepartment ? (
            <div>
              <div className="text-center mb-5 lg:mb-8">
                <h2 className="text-xl lg:text-4xl font-bold text-slate-100 mb-1 lg:mb-2">
                  Select a Department
                </h2>
                <p className="text-xs lg:text-base text-slate-400">
                  Choose a department to view its queue status
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-3 lg:gap-6">
                {departments.map((dept) => {
                  const totalWaiting = dept.services.reduce((sum, s) => sum + s.totalWaiting, 0);
                  const totalServed = dept.services.reduce((sum, s) => sum + s.totalServed, 0);

                  return (
                    <button
                      key={dept.departmentId}
                      onClick={() => handleDepartmentSelect(dept.departmentId)}
                      className="w-full bg-slate-900/70 border border-slate-700/50 rounded-xl lg:rounded-2xl p-4 lg:p-6 hover:border-cyan-500/50 hover:bg-slate-800/70 transition-all text-left"
                      type="button"
                    >
                      <div className="flex items-start gap-3 lg:gap-4 mb-3 lg:mb-4">
                        <div className="w-10 h-10 lg:w-14 lg:h-14 rounded-lg lg:rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 border border-cyan-500/30 flex items-center justify-center flex-shrink-0">
                          <Building2 className="w-5 h-5 lg:w-7 lg:h-7 text-cyan-400" />
                        </div>

                        <div className="flex-1 min-w-0">
                          <h3 className="text-base lg:text-2xl font-bold text-slate-100 mb-0.5 lg:mb-1">
                            {dept.departmentName}
                          </h3>
                          <p className="text-[10px] lg:text-sm text-slate-400">
                            {dept.services.length}{" "}
                            {dept.services.length === 1 ? "Service" : "Services"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-3 lg:pt-4 border-t border-slate-700/50">
                        <div className="flex items-center gap-1.5 lg:gap-2 text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5 lg:w-5 lg:h-5" />
                          <span className="text-xs lg:text-base font-semibold">
                            {totalServed} Served
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 lg:gap-2 text-amber-400">
                          <Users className="w-3.5 h-3.5 lg:w-5 lg:h-5" />
                          <span className="text-xs lg:text-base font-semibold">
                            {totalWaiting} Waiting
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div>
              <div className="mb-4 lg:mb-6 bg-slate-900/70 border border-slate-700/50 rounded-xl lg:rounded-2xl px-4 lg:px-6 py-3 lg:py-5">
                <p className="text-[10px] lg:text-xs text-slate-400 mb-0.5 lg:mb-1">
                  Viewing Department
                </p>
                <h2 className="text-lg lg:text-3xl font-bold text-slate-100 mb-2 lg:mb-3">
                  {selectedDepartment.departmentName}
                </h2>

                <div className="flex items-center gap-3 lg:gap-5 text-xs lg:text-base">
                  <div className="flex items-center gap-1.5 lg:gap-2 text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5 lg:w-5 lg:h-5" />
                    <span className="font-semibold">
                      {selectedDepartment.services.reduce((sum, s) => sum + s.totalServed, 0)} Served
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 lg:gap-2 text-amber-400">
                    <Users className="w-3.5 h-3.5 lg:w-5 lg:h-5" />
                    <span className="font-semibold">
                      {selectedDepartment.services.reduce((sum, s) => sum + s.totalWaiting, 0)} Waiting
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 lg:gap-6">
                {selectedDepartment.services.map((service) => (
                  <div
                    key={service.serviceId}
                    className="bg-slate-900/70 border border-slate-700/50 rounded-xl lg:rounded-2xl p-4 lg:p-6"
                  >
                    <div className="mb-3 lg:mb-4 pb-3 lg:pb-4 border-b border-slate-700/50">
                      <h3 className="text-base lg:text-xl font-bold text-slate-100 mb-2">
                        {service.serviceName}
                      </h3>

                      <div className="flex items-center gap-3 lg:gap-4 text-[10px] lg:text-sm">
                        <span className="flex items-center gap-1 lg:gap-1.5 text-emerald-400">
                          <CheckCircle2 className="w-3 h-3 lg:w-4 lg:h-4" />
                          Served: {service.totalServed}
                        </span>
                        <span className="flex items-center gap-1 lg:gap-1.5 text-amber-400">
                          <Users className="w-3 h-3 lg:w-4 lg:h-4" />
                          Waiting: {service.totalWaiting}
                        </span>
                      </div>
                    </div>

                    <div className="mb-3 lg:mb-4">
                      <p className="text-[10px] lg:text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 lg:mb-2">
                        Now Serving
                      </p>
                      {service.nowServing ? (
                        <div className="bg-gradient-to-r from-teal-500/20 to-cyan-500/20 border border-teal-500/40 rounded-lg lg:rounded-xl px-3 lg:px-4 py-2.5 lg:py-4 text-center">
                          <p className="text-2xl lg:text-4xl font-black text-teal-300 tracking-wider">
                            {service.nowServing}
                          </p>
                        </div>
                      ) : (
                        <div className="bg-slate-800/50 border border-slate-700 rounded-lg lg:rounded-xl px-3 lg:px-4 py-2 lg:py-3 text-center">
                          <p className="text-xs lg:text-sm text-slate-500 font-medium">
                            No one being served
                          </p>
                        </div>
                      )}
                    </div>

                    <div>
                      <p className="text-[10px] lg:text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5 lg:mb-2">
                        Next in Queue
                      </p>
                      {service.waitingTickets.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5 lg:gap-2">
                          {service.waitingTickets.slice(0, 6).map((ticket, idx) => (
                            <span
                              key={`${service.serviceId}-${ticket}-${idx}`}
                              className={`px-2.5 lg:px-3 py-1 lg:py-1.5 rounded-md lg:rounded-lg text-xs lg:text-sm font-bold ${
                                idx === 0
                                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                                  : "bg-slate-700/60 text-slate-300 border border-slate-600/50"
                              }`}
                            >
                              {ticket}
                            </span>
                          ))}
                          {service.waitingTickets.length > 6 && (
                            <span className="px-2.5 lg:px-3 py-1 lg:py-1.5 rounded-md lg:rounded-lg text-xs lg:text-sm font-bold bg-slate-700/60 text-slate-400 border border-slate-600/50">
                              +{service.waitingTickets.length - 6}
                            </span>
                          )}
                        </div>
                      ) : (
                        <p className="text-xs lg:text-sm text-slate-500 py-1.5 lg:py-2">
                          No tickets waiting
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-5 lg:mt-8 text-center">
            <div className="inline-flex items-center gap-2 bg-slate-900/60 border border-slate-700/50 rounded-full px-4 lg:px-6 py-2 lg:py-3">
              <TrendingUp className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-cyan-400" />
              <p className="text-[11px] lg:text-sm text-slate-400">Updates every 3 seconds</p>
            </div>
          </div>
        </div>
      </main>

      <footer className="bg-slate-900/90 border-t border-slate-700/50 backdrop-blur-sm mt-auto">
        <div className="max-w-md lg:max-w-7xl mx-auto px-4 lg:px-8 py-4 lg:py-6 text-center">
          <div className="mb-2 lg:mb-3">
            <h3 className="text-sm lg:text-lg font-bold text-cyan-400 mb-0.5 lg:mb-1">
              OptiQueue
            </h3>
            <p className="text-[10px] lg:text-sm text-slate-400">
              Intelligent Queue Management System
            </p>
          </div>
          <div className="pt-2 lg:pt-3 border-t border-slate-700/50">
            <p className="text-[9px] lg:text-xs text-slate-500">
              Created by <span className="text-slate-400 font-semibold">Kim Lester Evangelista</span>
            </p>
            <p className="text-[9px] lg:text-xs text-slate-500 mt-0.5 lg:mt-1">
              © 2025 Manuel S. Enverga University Foundation
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
