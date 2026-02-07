//src/app/(admin)/video-advertisement/layout/page.tsx
"use client";

import { useEffect, useState, useRef } from "react";
import { Layout, Check, Mic, Volume2 } from "lucide-react";

type DisplayLayout = "design1" | "design2" | "design3" | "design4";

export default function DisplayLayoutPage() {
  const [displayLayout, setDisplayLayout] = useState<DisplayLayout>("design1");
  const [loading, setLoading] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const channelRef = useRef<BroadcastChannel | null>(null);

  // Voice Control State
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<string>("");

  useEffect(() => {
    try {
      channelRef.current = new BroadcastChannel("video-volume");
    } catch {
      console.warn("BroadcastChannel not supported");
    }
    return () => {
      if (channelRef.current) channelRef.current.close();
    };
  }, []);

  useEffect(() => {
    const savedLayout = localStorage.getItem("displayLayout");
    if (savedLayout) {
      setDisplayLayout(savedLayout as DisplayLayout);
    }

    const savedVoice = localStorage.getItem("selectedVoiceURI");
    if (savedVoice) {
      setSelectedVoice(savedVoice);
    }

    // Load voices
    if (typeof window !== "undefined") {
      const loadVoices = () => {
        const availableVoices = window.speechSynthesis.getVoices();
        setVoices(availableVoices);
      };
      
      loadVoices();
      if (window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = loadVoices;
      }
    }
  }, []);

  const showToastMessage = (message: string) => {
    setToastMessage(message);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  const handleLayoutChange = async (newLayout: DisplayLayout) => {
    setLoading(true);
    setDisplayLayout(newLayout);
    localStorage.setItem("displayLayout", newLayout);

    if (channelRef.current) {
      try {
        channelRef.current.postMessage({
          type: "LAYOUT_CHANGE",
          layout: newLayout,
        });
      } catch (err) {
        console.warn("Failed to broadcast:", err);
      }
    }

    const names: Record<DisplayLayout, string> = {
      design1: "Design 1 (Red Theme)",
      design2: "Design 2 (Purple Theme)",
      design3: "Design 3 (Classic Table)",
      design4: "Design 4 (Teller / Ticket)",
    };

    showToastMessage(`Switched to ${names[newLayout]}`);
    setLoading(false);
  };

  const handleVoiceChange = (voiceURI: string) => {
    setSelectedVoice(voiceURI);
    localStorage.setItem("selectedVoiceURI", voiceURI);
    
    // Broadcast change
    if (channelRef.current) {
      try {
        channelRef.current.postMessage({
          type: "VOICE_CHANGE",
          voiceURI: voiceURI,
        });
      } catch (err) {
        console.warn("Failed to broadcast voice change:", err);
      }
    }
    
    const voice = voices.find(v => v.voiceURI === voiceURI);
    showToastMessage(`Voice changed to ${voice?.name || 'Default'}`);
  };

  return (
    <div className="w-full">
      {/* Toast Notification */}
      {showToast && (
        <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg">
          {toastMessage}
        </div>
      )}

      <div className="mx-auto w-full max-w-7xl px-3 sm:px-4 lg:px-0 py-4 sm:py-6 space-y-4 sm:space-y-6">
        {/* Header */}
        <div className="mb-2 sm:mb-4">
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
            Display Layout
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Choose how the queue display screen should be organized
          </p>
        </div>

        <div className="bg-card border rounded-lg shadow-md p-4 sm:p-6">
          <h2 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4 pb-2 border-b flex items-center gap-2">
            <Layout className="w-4 h-4 sm:w-5 sm:h-5" />
            Select Layout Style
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mt-4 sm:mt-6">
            {/* DESIGN 1 - Red Theme */}
            <button
              onClick={() => handleLayoutChange("design1")}
              disabled={loading}
              className={`relative border-2 rounded-lg overflow-hidden transition-all ${
                displayLayout === "design1"
                  ? "border-red-500 ring-2 ring-red-500/50 shadow-lg"
                  : "border-border hover:border-red-400 hover:shadow-md"
              }`}
            >
              <div className="aspect-video bg-gradient-to-br from-black to-gray-900 flex flex-col">
                {/* Header */}
                <div className="h-12 sm:h-14 bg-gradient-to-r from-red-800 via-red-700 to-red-800 flex items-center px-2.5 sm:px-3 border-b-2 border-red-900">
                  <div className="w-12 sm:w-16 h-7 sm:h-8 bg-white/20 rounded mr-2" />
                  <div className="flex-1 text-center">
                    <div className="text-base sm:text-lg font-black text-white">
                      OptiQueue
                    </div>
                    <div className="text-[10px] sm:text-xs text-white font-semibold">
                      MANUEL S. ENVERGA UNIVERSITY FOUNDATION
                    </div>
                  </div>
                  <div className="text-white text-right text-xs sm:text-sm font-mono font-bold">
                    14:30
                  </div>
                </div>

                {/* Content */}
                <div className="flex-1 flex gap-1.5 sm:gap-2 p-2.5 sm:p-3">
                  {/* Left - Video + Waiting */}
                  <div className="w-1/3 flex flex-col gap-1.5 sm:gap-2 h-full">
                    <div className="flex-1 bg-red-900 rounded border-[3px] border-red-700" />
                    <div className="h-20 sm:h-24 bg-white rounded border-[3px] border-red-700 flex flex-col overflow-hidden">
                      <div className="h-7 sm:h-8 bg-gradient-to-r from-red-700 to-red-600 flex items-center justify-center">
                        <span className="text-[10px] sm:text-xs font-black text-white uppercase">
                          WAITING
                        </span>
                      </div>
                      <div className="flex-1 grid grid-cols-3 gap-1 p-1.5 sm:p-2">
                        {["ACC", "CASH", "REG"].map((dept, i) => (
                          <div key={i} className="space-y-0.5 sm:space-y-1">
                            <div className="h-3 bg-gradient-to-r from-red-700 to-red-600 rounded text-[9px] sm:text-[10px] text-white text-center font-bold">
                              {dept}
                            </div>
                            <div className="h-4 bg-yellow-400 text-gray-900 text-[9px] sm:text-[10px] font-black text-center rounded">
                              ###
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right - single column of wide rows */}
                  <div className="w-2/3 flex flex-col gap-1.5 sm:gap-2 h-full">
                    {[1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className="flex bg-gradient-to-br from-white to-gray-50 rounded border-[3px] border-red-700 overflow-hidden h-full"
                      >
                        <div className="w-12 sm:w-14 bg-gradient-to-b from-red-700 to-red-800 flex flex-col items-center justify-center border-r-2 border-red-900 px-1.5">
                          <span className="text-[9px] sm:text-[10px] text-white uppercase font-bold">
                            CNT
                          </span>
                          <span className="text-lg sm:text-xl font-black text-white">
                            {i}
                          </span>
                        </div>

                        <div className="flex-1 flex flex-col justify-center px-2.5 sm:px-3 py-1.5 sm:py-2">
                          <div className="flex items-center gap-2 sm:gap-3">
                            <div className="flex-1">
                              <span className="text-[9px] sm:text-[10px] text-gray-600 uppercase font-bold">
                                Ticket
                              </span>
                              <div className="mt-0.5 bg-slate-900 text-white rounded px-2 py-1 text-xs sm:text-sm font-black tracking-[0.25em] text-center">
                                {i === 1 ? "####" : "—"}
                              </div>
                            </div>
                            <div className="w-24 sm:w-32">
                              <span className="text-[9px] sm:text-[10px] text-gray-600 uppercase font-bold">
                                Service
                              </span>
                              <div className="mt-0.5 bg-white border border-gray-300 rounded px-2 py-1 text-[10px] sm:text-xs font-semibold text-gray-800 truncate">
                                {i === 1 ? "Service" : "—"}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {displayLayout === "design1" && (
                <div className="absolute top-2.5 sm:top-3 right-2.5 sm:right-3 bg-red-500 text-white p-1.5 sm:p-2 rounded-full shadow-lg">
                  <Check className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
              )}

              <div className="p-3 sm:p-4 bg-white border-t">
                <p className="font-semibold text-xs sm:text-sm flex items-center gap-1.5 sm:gap-2">
                  {displayLayout === "design1" && (
                    <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-red-500" />
                  )}
                  Design 1 - Red Theme
                </p>
                <p className="text-[11px] sm:text-xs text-muted-foreground mt-1">
                  Classic layout: video + waiting left, tall single-column
                  counter list right with big ticket numbers.
                </p>
              </div>
            </button>

            {/* DESIGN 2 - Purple Theme */}
            <button
              onClick={() => handleLayoutChange("design2")}
              disabled={loading}
              className={`relative border-2 rounded-lg overflow-hidden transition-all ${
                displayLayout === "design2"
                  ? "border-purple-500 ring-2 ring-purple-500/50 shadow-lg"
                  : "border-border hover:border-purple-400 hover:shadow-md"
              }`}
            >
              <div className="aspect-video bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex flex-col overflow-hidden">
                <div className="h-14 sm:h-16 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 flex items-center px-4 sm:px-6 border-b-4 border-purple-400">
                  <div className="w-10 sm:w-12 h-10 sm:h-12 bg-white/20 rounded-lg mr-4 sm:mr-6" />
                  <div className="flex-1 text-center">
                    <div className="text-lg sm:text-2xl font-black text-white tracking-tight">
                      OptiQueue
                    </div>
                    <div className="text-[10px] sm:text-xs text-purple-100 font-semibold mt-0.5 sm:mt-1">
                      MANUEL S. ENVERGA UNIVERSITY FOUNDATION
                    </div>
                  </div>
                  <div className="bg-white/10 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-white font-mono font-bold text-xs sm:text-sm ml-auto">
                    14:30:25
                  </div>
                </div>

                <div className="flex-1 flex gap-3 sm:gap-6 p-3 sm:p-6">
                  <div className="w-[40%] flex flex-col gap-3 sm:gap-4 h-full">
                    <div className="flex-1 bg-white rounded-2xl border-4 border-purple-500 shadow-2xl" />

                    <div className="h-24 sm:h-28 bg-white rounded-xl border border-border shadow-sm flex flex-col overflow-hidden">
                      <div className="h-7 sm:h-8 bg-gradient-to-r from-purple-600 to-pink-600 flex items-center justify-center">
                        <span className="text-[10px] sm:text-xs font-black text-white uppercase">
                          WAITING
                        </span>
                      </div>
                      <div className="flex-1 grid grid-cols-3 gap-1 p-1.5 sm:p-2">
                        {["ACC", "CASH", "REG"].map((dept, i) => (
                          <div key={i} className="space-y-0.5 sm:space-y-1">
                            <div className="h-3 bg-gradient-to-r from-purple-600 to-pink-600 rounded text-[9px] sm:text-[10px] text-white text-center font-bold">
                              {dept}
                            </div>
                            <div className="h-4 bg-yellow-400 text-gray-900 text-[9px] sm:text-[10px] font-black text-center rounded">
                              ###
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="w-[60%] bg-white rounded-2xl border-4 border-purple-500 shadow-2xl p-2 sm:p-3 flex flex-col h-full overflow-hidden">
                    <div className="text-center text-purple-700 font-black text-[11px] sm:text-sm mb-1 sm:mb-1.5 uppercase tracking-wider flex-shrink-0">
                      📋 Service Status
                    </div>

                    <div className="flex-1 space-y-1 sm:space-y-1.5 overflow-y-auto pr-1">
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                        <div
                          key={i}
                          className="bg-gradient-to-r from-slate-50 to-slate-100 rounded-md border-2 border-purple-300 px-2 py-1.5 hover:shadow-md flex-shrink-0"
                        >
                          <div className="grid grid-cols-3 gap-1.5 sm:gap-2 items-center text-[10px] sm:text-xs">
                            <div className="flex flex-col items-center">
                              <span className="font-bold text-purple-600 uppercase text-[8px] leading-tight">
                                Counter
                              </span>
                              <div className="w-7 sm:w-8 h-7 sm:h-8 bg-gradient-to-br from-purple-600 to-pink-600 rounded flex items-center justify-center shadow">
                                <span className="font-black text-white text-xs sm:text-sm">
                                  {i}
                                </span>
                              </div>
                            </div>

                            <div className="flex flex-col items-center">
                              <span className="font-bold text-purple-600 uppercase text-[8px] leading-tight">
                                Service
                              </span>
                              <div className="w-full bg-white rounded px-1 sm:px-1.5 py-1 border border-purple-200 text-center">
                                <span className="font-bold text-gray-800 text-[9px] sm:text-[10px] leading-tight">
                                  {i === 1 ? "Service" : "—"}
                                </span>
                              </div>
                            </div>

                            <div className="flex flex-col items-center">
                              <span className="font-bold text-purple-600 uppercase text-[8px] leading-tight">
                                Ticket
                              </span>
                              {i === 1 ? (
                                <div className="w-full bg-gradient-to-br from-purple-600 to-pink-600 text-white rounded px-1.5 sm:px-2 py-1.5 text-center font-black text-xs sm:text-sm shadow">
                                  ####
                                </div>
                              ) : (
                                <div className="w-full bg-gray-100 text-gray-300 rounded px-1.5 sm:px-2 py-1.5 text-center font-bold text-[10px] sm:text-[11px]">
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

              {displayLayout === "design2" && (
                <div className="absolute top-2.5 sm:top-3 right-2.5 sm:right-3 bg-purple-500 text-white p-1.5 sm:p-2 rounded-full shadow-lg">
                  <Check className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
              )}

              <div className="p-3 sm:p-4 bg-white border-t">
                <p className="font-semibold text-xs sm:text-sm flex items-center gap-1.5 sm:gap-2">
                  {displayLayout === "design2" && (
                    <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-purple-500" />
                  )}
                  Design 2 - Purple Theme
                </p>
                <p className="text-[11px] sm:text-xs text-muted-foreground mt-1">
                  Modern layout: video + shared waiting left, compact 8-counter
                  table right.
                </p>
              </div>
            </button>

            {/* DESIGN 3 - Classic Table */}
            <button
              onClick={() => handleLayoutChange("design3")}
              disabled={loading}
              className={`relative border-2 rounded-lg overflow-hidden transition-all ${
                displayLayout === "design3"
                  ? "border-red-600 ring-2 ring-red-600/50 shadow-lg"
                  : "border-border hover:border-red-500 hover:shadow-md"
              }`}
            >
              <div className="aspect-video bg-gradient-to-br from-gray-100 via-white to-gray-100 flex flex-col">
                <div className="h-12 sm:h-14 bg-gradient-to-r from-red-800 via-red-700 to-red-800 flex items-center px-2.5 sm:px-3 border-b-4 border-red-900">
                  <div className="w-12 sm:w-14 h-10 sm:h-12 bg-white/20 rounded-lg mr-2" />
                  <div className="flex-1 text-center">
                    <div className="text-base sm:text-lg font-black text-white uppercase">
                      OptiQueue
                    </div>
                    <div className="text-[10px] sm:text-xs text-white/90 font-semibold">
                      MANUEL S. ENVERGA UNIVERSITY FOUNDATION
                    </div>
                  </div>
                  <div className="bg-white/20 px-2 sm:px-3 py-1 rounded-lg text-white font-mono font-bold text-xs sm:text-sm">
                    14:30
                  </div>
                </div>

                <div className="flex-1 flex gap-2 sm:gap-3 p-2 sm:p-3">
                  <div className="w-[35%] flex flex-col gap-2">
                    <div className="flex-1 bg-black rounded-xl border-4 border-red-700 shadow-xl" />
                    <div className="space-y-1.5 bg-white rounded-lg border-2 border-red-700 p-2">
                      {["Accounting", "Cashier", "Registrar"].map((dept, i) => (
                        <div
                          key={i}
                          className="bg-gradient-to-r from-red-700 to-red-900 rounded-md p-2"
                        >
                          <div className="text-[9px] sm:text-[10px] text-white font-bold text-center mb-1">
                            {dept.toUpperCase()}
                          </div>
                          <div className="grid grid-cols-3 gap-1">
                            {["###", "###", "—"].map((t, idx) => (
                              <div
                                key={idx}
                                className="bg-white rounded text-[8px] sm:text-[9px] font-black text-red-900 text-center py-0.5"
                              >
                                {t}
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="w-[65%] bg-white rounded-xl border-2 border-red-900 shadow-xl overflow-hidden flex flex-col">
                    <div className="bg-gradient-to-r from-red-800 via-red-700 to-red-800 px-2 py-1.5 border-b-2 border-red-900">
                      <div className="text-[10px] sm:text-xs font-bold text-white text-center uppercase tracking-wide">
                        Service Status
                      </div>
                    </div>

                    <div className="flex-1 overflow-hidden">
                      <div className="bg-red-700 text-white grid grid-cols-3 gap-px text-[9px] sm:text-[10px] font-bold uppercase">
                        <div className="bg-red-700 px-2 py-1.5 text-center">
                          Counter
                        </div>
                        <div className="bg-red-700 px-2 py-1.5 text-center">
                          Service
                        </div>
                        <div className="bg-red-700 px-2 py-1.5 text-center">
                          Queue #
                        </div>
                      </div>

                      <div className="space-y-px bg-red-200">
                        {[1, 2, 3, 4].map((i) => (
                          <div
                            key={i}
                            className="grid grid-cols-3 gap-px text-[9px] sm:text-[10px] items-center bg-white"
                          >
                            <div className="flex items-center justify-center py-2">
                              <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-gradient-to-br from-red-700 to-red-900 flex items-center justify-center">
                                <span className="text-white font-black text-[10px] sm:text-xs">
                                  {i}
                                </span>
                              </div>
                            </div>
                            <div className="text-center py-2 font-bold text-red-900">
                              {i === 1 ? "Service" : "—"}
                            </div>
                            <div className="flex items-center justify-center py-2">
                              {i === 1 ? (
                                <div className="bg-gradient-to-r from-red-700 to-red-900 text-white px-2 py-1 rounded font-black text-[10px] sm:text-xs tracking-wider">
                                  ####
                                </div>
                              ) : (
                                <div className="text-gray-400 font-bold">
                                  —
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {displayLayout === "design3" && (
                <div className="absolute top-2.5 sm:top-3 right-2.5 sm:right-3 bg-red-600 text-white p-1.5 sm:p-2 rounded-full shadow-lg">
                  <Check className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
              )}

              <div className="p-3 sm:p-4 bg-white border-t">
                <p className="font-semibold text-xs sm:text-sm flex items-center gap-1.5 sm:gap-2">
                  {displayLayout === "design3" && (
                    <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-red-600" />
                  )}
                  Design 3 - Classic Table
                </p>
                <p className="text-[11px] sm:text-xs text-muted-foreground mt-1">
                  Traditional layout: video + department buttons left, clean
                  table with counter/service/queue columns right.
                </p>
              </div>
            </button>

            {/* DESIGN 4 - Teller / Ticket NO. */}
<button
  onClick={() => handleLayoutChange("design4")}
  disabled={loading}
  className={`relative border-2 rounded-lg overflow-hidden transition-all ${
    displayLayout === "design4"
      ? "border-red-700 ring-2 ring-red-700/50 shadow-lg"
      : "border-border hover:border-red-700 hover:shadow-md"
  }`}
>
  <div className="aspect-video bg-[#f5f5f5] flex flex-col">
    {/* Header - like Design 1/2/3 */}
    <div className="h-12 sm:h-14 bg-gradient-to-r from-[#800000] via-red-700 to-[#800000] flex items-center px-2.5 sm:px-3 border-b-4 border-[#800000]">
      <div className="w-12 sm:w-14 h-10 sm:h-12 bg-white/20 rounded-lg mr-2" />
      <div className="flex-1 text-center">
        <div className="text-base sm:text-lg font-black text-white uppercase">
          OptiQueue
        </div>
        <div className="text-[10px] sm:text-xs text-white/90 font-semibold">
          MANUEL S. ENVERGA UNIVERSITY FOUNDATION
        </div>
      </div>
      <div className="bg-white/20 px-2 sm:px-3 py-1 rounded-lg text-white font-mono font-bold text-xs sm:text-sm">
        14:30
      </div>
    </div>

    {/* Content */}
    <div className="flex-1 flex p-2 sm:p-3 gap-2 sm:gap-3">
      {/* Left - Video */}
      <div className="w-[45%] flex items-stretch">
        <div className="flex-1 rounded-[8px] border-[3px] sm:border-[4px] border-[#800000] bg-black" />
      </div>

      {/* Right - Teller Table */}
      <div className="w-[55%] flex items-stretch">
        <div className="flex-1 flex flex-col rounded-[8px] border-[3px] sm:border-[4px] border-[#800000] bg-white overflow-hidden">
          {/* Table Header */}
          <div className="flex bg-[#800000] text-white border-b-2 border-[#800000]">
            <div className="w-1/2 border-r border-white/20 px-2 sm:px-3 py-2 sm:py-2.5 text-center">
              <span className="text-xs sm:text-sm font-extrabold tracking-wide">
                TELLER
              </span>
            </div>
            <div className="w-1/2 px-2 sm:px-3 py-2 sm:py-2.5 text-center">
              <span className="text-xs sm:text-sm font-extrabold tracking-wide">
                TICKET NO.
              </span>
            </div>
          </div>

          {/* Table Rows */}
          <div className="flex-1 bg-[#f4f4f4] overflow-hidden">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="flex border-b border-[#e1e1e1] last:border-b-0 h-[25%]"
              >
                <div className="w-1/2 border-r border-[#e1e1e1] bg-[#f8f8f8] flex items-center justify-center">
                  <span className="text-base sm:text-xl font-bold text-[#333333]">
                    {i}
                  </span>
                </div>
                <div className="w-1/2 bg-[#f8f8f8] flex items-center justify-center">
                  <span className="text-base sm:text-xl font-extrabold tracking-[0.15em] text-[#333333]">
                    {i === 1 ? "####" : "—"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>

    {/* Footer */}
    <div className="h-4 sm:h-5 bg-gradient-to-r from-[#800000] via-red-800 to-[#800000] border-t-2 border-[#800000]" />
  </div>

  {displayLayout === "design4" && (
    <div className="absolute top-2.5 sm:top-3 right-2.5 sm:right-3 bg-red-700 text-white p-1.5 sm:p-2 rounded-full shadow-lg">
      <Check className="w-4 h-4 sm:w-5 sm:h-5" />
    </div>
  )}

  <div className="p-3 sm:p-4 bg-white border-t">
    <p className="font-semibold text-xs sm:text-sm flex items-center gap-1.5 sm:gap-2">
      {displayLayout === "design4" && (
        <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-red-700" />
      )}
      Design 4 - Teller & Ticket
    </p>
    <p className="text-[11px] sm:text-xs text-muted-foreground mt-1">
      Split layout: tall video on the left, bold teller / ticket
      number table on the right (8 counters max).
    </p>
  </div>
</button>

          </div>
        </div>

        {/* Voice Control Section */}
        <div className="bg-card border rounded-lg shadow-md p-4 sm:p-6">
          <h2 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4 pb-2 border-b flex items-center gap-2">
            <Mic className="w-4 h-4 sm:w-5 sm:h-5" />
            Voice Announcement Settings
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium mb-2">Select Voice</label>
              <select 
                className="w-full p-2 border rounded-md bg-background"
                value={selectedVoice}
                onChange={(e) => handleVoiceChange(e.target.value)}
              >
                <option value="">Default System Voice</option>
                {/* Filipino Voices First */}
                {voices.filter(v => v.lang.includes('PH') || v.name.toLowerCase().includes('filipino') || v.name.toLowerCase().includes('tagalog')).length > 0 && (
                  <optgroup label="🇵🇭 Filipino / Tagalog">
                    {voices.filter(v => v.lang.includes('PH') || v.name.toLowerCase().includes('filipino') || v.name.toLowerCase().includes('tagalog')).map((voice) => (
                      <option key={voice.voiceURI} value={voice.voiceURI}>
                        {voice.name} ({voice.lang})
                      </option>
                    ))}
                  </optgroup>
                )}
                {/* English Voices */}
                <optgroup label="English">
                  {voices.filter(v => v.lang.startsWith('en') && !v.lang.includes('PH')).map((voice) => (
                    <option key={voice.voiceURI} value={voice.voiceURI}>
                      {voice.name} ({voice.lang})
                    </option>
                  ))}
                </optgroup>
                {/* Other Voices */}
                <optgroup label="Other Languages">
                  {voices.filter(v => !v.lang.startsWith('en') && !v.lang.includes('PH') && !v.name.toLowerCase().includes('filipino')).map((voice) => (
                    <option key={voice.voiceURI} value={voice.voiceURI}>
                      {voice.name} ({voice.lang})
                    </option>
                  ))}
                </optgroup>
              </select>
              <p className="text-xs text-muted-foreground mt-2">
                Choose the voice used for ticket announcements. 
                <br/>Note: Voices are provided by your browser/OS.
              </p>
            </div>
            
            <div className="bg-muted/50 p-4 rounded-lg flex items-center gap-4">
              <div className="h-10 w-10 bg-primary/10 rounded-full flex items-center justify-center text-primary">
                <Volume2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-medium text-sm">Test Voice</h3>
                <div className="flex gap-2 items-center">
                  <button 
                    onClick={() => {
                      const msg = new SpeechSynthesisUtterance("Now serving ticket A 101");
                      if (selectedVoice) {
                          const voice = voices.find(v => v.voiceURI === selectedVoice);
                          if (voice) msg.voice = voice;
                      }
                      window.speechSynthesis.speak(msg);
                    }}
                    className="text-xs text-primary hover:underline mt-1 font-medium"
                  >
                    Click to play sample
                  </button>
                  <span className="text-muted-foreground text-[10px]">•</span>
                  <button 
                    onClick={() => handleVoiceChange(selectedVoice)} // Re-broadcast
                    className="text-xs text-muted-foreground hover:text-primary hover:underline mt-1"
                  >
                    Resync Displays
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}