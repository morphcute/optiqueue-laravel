"use client";

import { useEffect, useState, useRef } from "react";
import toast, { Toaster } from "react-hot-toast";
import { Layout, Check } from "lucide-react";

export default function DisplayLayoutPage() {
  const [displayLayout, setDisplayLayout] =
    useState<"design1" | "design2">("design1");
  const [loading, setLoading] = useState(false);
  const channelRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    try {
      channelRef.current = new BroadcastChannel("video-volume");
    } catch (err) {
      console.warn("BroadcastChannel not supported");
    }
    return () => {
      if (channelRef.current) channelRef.current.close();
    };
  }, []);

  useEffect(() => {
    const savedLayout = localStorage.getItem("displayLayout");
    if (savedLayout) {
      setDisplayLayout(savedLayout as "design1" | "design2");
    }
  }, []);

  const handleLayoutChange = async (newLayout: "design1" | "design2") => {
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

    toast.success(
      `Switched to ${
        newLayout === "design1"
          ? "Design 1 (Red Theme)"
          : "Design 2 (Purple Theme)"
      }`
    );
    setLoading(false);
  };

  return (
    <div className="w-full">
      <Toaster position="top-center" />

      <div className="mx-auto w-full max-w-5xl px-3 sm:px-4 lg:px-0 py-4 sm:py-6 space-y-4 sm:space-y-6">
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 mt-4 sm:mt-6">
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
                      UNIVERSITY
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
                        {["A", "C", "R"].map((dept, i) => (
                          <div key={i} className="space-y-0.5 sm:space-y-1">
                            <div className="h-3 bg-gradient-to-r from-red-700 to-red-600 rounded text-[9px] sm:text-[10px] text-white text-center font-bold">
                              {dept}
                            </div>
                            <div className="h-4 bg-yellow-400 text-gray-900 text-[9px] sm:text-[10px] font-black text-center rounded">
                              REQ001
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right - 2x4 Counter Grid */}
                  <div className="w-2/3 grid grid-cols-2 gap-1.5 sm:gap-2 h-full">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className="flex flex-col bg-gradient-to-br from-white to-gray-50 rounded border-[3px] border-red-700 overflow-hidden h-full"
                      >
                        <div className="bg-gradient-to-r from-red-700 to-red-600 h-12 sm:h-14 flex flex-col justify-center px-2.5 sm:px-3 border-b-2 border-red-900">
                          <span className="text-[10px] sm:text-xs text-white uppercase font-bold">
                            COUNTER
                          </span>
                          <span className="text-xl sm:text-2xl font-black text-white">
                            {i}
                          </span>
                        </div>
                        <div className="h-10 sm:h-12 bg-gray-50 px-2.5 sm:px-3 py-1.5 sm:py-2 border-b-2 border-gray-300 flex flex-col justify-center">
                          <span className="text-[10px] sm:text-xs text-gray-600 uppercase font-bold">
                            Service
                          </span>
                          <span className="text-xs sm:text-sm font-bold text-gray-800">
                            Request
                          </span>
                        </div>
                        <div className="flex-1 min-h-16 sm:min-h-20 bg-gradient-to-b from-white to-gray-100 flex flex-col items-center justify-center px-2.5 sm:px-3 py-2 sm:py-3">
                          <span className="text-[10px] sm:text-xs text-red-700 uppercase font-bold mb-1.5 sm:mb-2">
                            Now Serving
                          </span>
                          <div className="bg-gradient-to-br from-red-700 via-red-600 to-red-800 text-white px-3 sm:px-4 py-2 sm:py-3 rounded-lg text-base sm:text-xl font-black w-full text-center shadow-lg">
                            REQ005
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
                  Classic 2-column layout: video/waiting left (33%), 8 counters
                  right (67%)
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
                {/* Header */}
                <div className="h-14 sm:h-16 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 flex items-center px-4 sm:px-6 border-b-4 border-purple-400">
                  <div className="w-10 sm:w-12 h-10 sm:h-12 bg-white/20 rounded-lg mr-4 sm:mr-6" />
                  <div className="flex-1 text-center">
                    <div className="text-lg sm:text-2xl font-black text-white tracking-tight">
                      OptiQueue
                    </div>
                    <div className="text-[10px] sm:text-xs text-purple-100 font-semibold mt-0.5 sm:mt-1">
                      MANUEL S. ENVERGA UNIVERSITY
                    </div>
                  </div>
                  <div className="bg-white/10 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-white font-mono font-bold text-xs sm:text-sm ml-auto">
                    14:30:25
                  </div>
                </div>

                {/* Main Content */}
                <div className="flex-1 flex gap-3 sm:gap-6 p-3 sm:p-6">
                  {/* Left Panel */}
                  <div className="w-[40%] flex flex-col gap-3 sm:gap-4 h-full">
                    {/* Video */}
                    <div className="flex-1 bg-white rounded-2xl border-4 border-purple-500 shadow-2xl" />

                    {/* Waiting */}
                    <div className="h-24 sm:h-28 bg-white rounded-2xl border-l-4 border-purple-500 p-2.5 sm:p-3 shadow-lg flex flex-col">
                      <div className="text-center text-purple-700 font-black text-[11px] sm:text-sm mb-1.5 sm:mb-2 uppercase tracking-wider">
                        WAITING
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 sm:gap-2 flex-1">
                        {["Accounting", "Cashier", "Register"].map(
                          (dept, i) => (
                            <div key={i} className="space-y-0.5 sm:space-y-1">
                              <div className="bg-gradient-to-r from-purple-600 to-pink-600 text-white py-0.5 sm:py-1 px-1 rounded font-bold text-[9px] sm:text-[10px] text-center uppercase">
                                {dept.slice(0, 3)}
                              </div>
                              <div className="py-1 sm:py-1.5 bg-yellow-400 text-gray-900 font-black text-xs sm:text-sm text-center rounded shadow">
                                PAY200
                              </div>
                              <div className="py-0.5 sm:py-1 bg-blue-200 text-blue-900 font-black text-[9px] sm:text-[11px] text-center rounded">
                                REQ004
                              </div>
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right Panel */}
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
                            {/* Counter */}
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

                            {/* Service */}
                            <div className="flex flex-col items-center">
                              <span className="font-bold text-purple-600 uppercase text-[8px] leading-tight">
                                Service
                              </span>
                              <div className="w-full bg-white rounded px-1 sm:px-1.5 py-1 border border-purple-200 text-center">
                                <span className="font-bold text-gray-800 text-[9px] sm:text-[10px] leading-tight">
                                  Request
                                </span>
                              </div>
                            </div>

                            {/* Ticket */}
                            <div className="flex flex-col items-center">
                              <span className="font-bold text-purple-600 uppercase text-[8px] leading-tight">
                                Ticket
                              </span>
                              {i === 1 ? (
                                <div className="w-full bg-gradient-to-br from-purple-600 to-pink-600 text-white rounded px-1.5 sm:px-2 py-1.5 text-center font-black text-xs sm:text-sm shadow">
                                  REQ005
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
                  Modern layout: video top-left (40%), compact 8-counter table
                  right (60%)
                </p>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
