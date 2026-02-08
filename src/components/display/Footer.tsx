"use client";

import { Terminal, Megaphone } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

interface FooterProps {
  variant?: "red" | "purple" | "slate";
  /** When provided, use SSE-sourced news (no polling) */
  newsItems?: string[];
  newsEnabled?: boolean;
}

interface NewsItem {
  id: number;
  message: string;
  active: boolean;
}

type DisplayBranding = {
  footerText?: string;
};

const MARQUEE_DUPLICATES = 1;

export default function Footer({
  variant = "red",
  newsItems: newsItemsProp,
  newsEnabled: newsEnabledProp,
}: FooterProps) {
  const [newsItems, setNewsItems] = useState<string[]>([]);
  const [enabled, setEnabled] = useState(false);
  const [branding, setBranding] = useState<DisplayBranding | null>(null);
  const useSSENews = newsItemsProp !== undefined && newsEnabledProp !== undefined;
  const displayNewsItems = useSSENews ? newsItemsProp : newsItems;
  const displayEnabled = useSSENews ? newsEnabledProp : enabled;

  const marqueeContainerRef = useRef<HTMLDivElement | null>(null);
  const marqueeTrackRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch("/api/settings/login");
        if (!res.ok) return;
        const data = (await res.json()) as DisplayBranding;
        if (!cancelled) setBranding(data);
      } catch {
        return;
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const footerText = branding?.footerText || "© 2026 MSEUF - Candelaria Inc.";

  useEffect(() => {
    if (useSSENews) return; // News from SSE (display-sse), no polling
    const fetchNews = async () => {
      try {
        const res = await fetch("/api/display/news-flash", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          setEnabled(data.enabled);
          if (data.items && Array.isArray(data.items)) {
            const activeItems = data.items
              .filter((item: NewsItem) => item.active)
              .map((item: NewsItem) => item.message);
            setNewsItems(activeItems);
          } else {
            setNewsItems([]);
          }
        }
      } catch (err) {
        console.error("Failed to fetch news flash", err);
      }
    };
    fetchNews();
    const interval = setInterval(fetchNews, 10000);
    window.addEventListener("focus", fetchNews);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", fetchNews);
    };
  }, [useSSENews]);

  useEffect(() => {
    if (useSSENews) return;
    const onSync = () => {
      void (async () => {
        try {
          const res = await fetch("/api/display/news-flash", { cache: "no-store" });
          if (!res.ok) return;
          const data = await res.json();
          setEnabled(data.enabled);
          if (data.items && Array.isArray(data.items)) {
            const activeItems = data.items
              .filter((item: NewsItem) => item.active)
              .map((item: NewsItem) => item.message);
            setNewsItems(activeItems);
          } else {
            setNewsItems([]);
          }
        } catch {
          return;
        }
      })();
    };

    let bc: BroadcastChannel | null = null;
    if (typeof window !== "undefined" && "BroadcastChannel" in window) {
      bc = new BroadcastChannel("optiqueue-newsflash");
      bc.addEventListener("message", onSync);
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key === "optiqueue:newsflash:updated") onSync();
    };
    window.addEventListener("storage", onStorage);

    return () => {
      if (bc) {
        bc.removeEventListener("message", onSync);
        bc.close();
      }
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const gradients = {
    red: "from-red-950 via-red-900 to-red-950",
    purple: "from-slate-950 via-purple-900 to-slate-950",
    slate: "from-slate-900 via-slate-800 to-slate-900",
  };

  const borders = {
    red: "border-t-4 border-red-800",
    purple: "border-t-4 border-purple-700",
    slate: "border-t-4 border-slate-700",
  };

  const totalChars = displayNewsItems.join("").length;
  const duration = totalChars ? Math.min(45, Math.max(12, totalChars * 0.12)) : 18;
  const marqueeStyle: CSSProperties = {
    ["--marquee-duration" as any]: `${duration}s`,
  };

  useLayoutEffect(() => {
    if (!displayEnabled || displayNewsItems.length === 0) return;
    const container = marqueeContainerRef.current;
    const track = marqueeTrackRef.current;
    if (!container || !track) return;

    const apply = () => {
      const containerWidth = container.clientWidth;
      const trackWidth = track.scrollWidth;
      const startPx = containerWidth;
      const endPx = -trackWidth;
      const distance = startPx - endPx;

      const pxPerSecond = 80;
      const durationSeconds = Math.min(60, Math.max(10, distance / pxPerSecond));

      track.style.setProperty("--marquee-start", `${startPx}px`);
      track.style.setProperty("--marquee-end", `${endPx}px`);
      track.style.setProperty("--marquee-duration", `${durationSeconds}s`);
    };

    apply();
    const onResize = () => apply();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [displayEnabled, displayNewsItems]);

  return (
    <div
      className={`flex-shrink-0 ${borders[variant]} bg-gradient-to-r ${gradients[variant]} py-3 text-center text-white shadow-[0_-5px_15px_rgba(0,0,0,0.3)] z-40 relative overflow-hidden`}
    >
      <div className="flex flex-col md:flex-row items-center justify-between px-6 gap-2 h-full">
        {/* Left: Copyright */}
        <div className="flex items-center gap-2 text-xs font-bold opacity-70 uppercase tracking-widest flex-shrink-0 z-10">
          <span>{footerText}</span>
        </div>

        {/* Center: News Flash or System Status */}
        <div className="flex-1 flex justify-center items-center overflow-hidden px-4 w-full h-8 relative">
          {displayEnabled && displayNewsItems.length > 0 ? (
            <div
              ref={marqueeContainerRef}
              className="display-marquee w-full h-full overflow-hidden flex items-center relative mask-linear-fade"
            >
              <div
                className="display-marquee-track flex whitespace-nowrap will-change-transform"
                style={marqueeStyle}
                ref={marqueeTrackRef}
              >
                {Array.from({ length: MARQUEE_DUPLICATES }).map((_, dupIdx) => (
                  <div key={dupIdx} className="flex items-center">
                    {displayNewsItems.map((item, idx) => (
                      <div key={`${dupIdx}-${idx}`} className="flex items-center">
                        <Megaphone className="w-4 h-4 mr-3 text-yellow-300" />
                        <span className="text-sm font-medium text-yellow-300">{item}</span>
                        <span className="mx-12 text-yellow-300/50">|</span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-2 bg-black/20 px-3 py-1 rounded-full border border-white/5">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse shadow-[0_0_10px_#22c55e]" />
              <span className="text-[10px] font-mono font-bold text-green-400 uppercase tracking-wider">System Online</span>
            </div>
          )}
        </div>

        {/* Right: Developers */}
        <div className="flex items-center gap-2 text-[10px] opacity-50 hover:opacity-100 transition-opacity duration-300 flex-shrink-0 z-10">
          <Terminal className="w-3 h-3" />
          <span className="font-mono">Devs: Kim Lester Evangelista and Ronnel Maala</span>
        </div>
      </div>
    </div>
  );
}
