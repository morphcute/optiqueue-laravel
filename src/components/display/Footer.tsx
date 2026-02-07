"use client";

import { Terminal, Megaphone } from "lucide-react";
import { useEffect, useState } from "react";

interface FooterProps {
  variant?: "red" | "purple" | "slate";
}

interface NewsItem {
  id: number;
  message: string;
  active: boolean;
}

export default function Footer({ variant = "red" }: FooterProps) {
  const [newsContent, setNewsContent] = useState("");
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const fetchNews = async () => {
      try {
        const res = await fetch("/api/display/news-flash", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          // console.log("News Flash Data:", data); // Debugging
          setEnabled(data.enabled);
          
          if (data.items && Array.isArray(data.items)) {
            // Filter active items and join them
            const activeItems = data.items
              .filter((item: NewsItem) => item.active)
              .map((item: NewsItem) => item.message);
            
            if (activeItems.length > 0) {
              setNewsContent(activeItems.join("  •  "));
            } else {
              setNewsContent("");
            }
          } else {
            setNewsContent("");
          }
        }
      } catch (err) {
        console.error("Failed to fetch news flash", err);
      }
    };

    fetchNews();
    // Refresh every minute to keep updated without refresh
    const interval = setInterval(fetchNews, 60000);
    return () => clearInterval(interval);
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

  return (
    <div
      className={`flex-shrink-0 ${borders[variant]} bg-gradient-to-r ${gradients[variant]} py-3 text-center text-white shadow-[0_-5px_15px_rgba(0,0,0,0.3)] z-40 relative overflow-hidden`}
    >
      <style jsx global>{`
        @keyframes marquee {
          0% { transform: translateX(100%); }
          100% { transform: translateX(-100%); }
        }
        .animate-marquee {
          animation: marquee 30s linear infinite;
        }
        /* Pause on hover for readability */
        .animate-marquee:hover {
          animation-play-state: paused;
        }
      `}</style>

      <div className="flex flex-col md:flex-row items-center justify-between px-6 gap-2 h-full">
        {/* Left: Copyright */}
        <div className="flex items-center gap-2 text-xs font-bold opacity-70 uppercase tracking-widest flex-shrink-0 z-10">
          <span>© 2026 MSEUF - Candelaria Inc.</span>
        </div>

        {/* Center: News Flash or System Status */}
        <div className="flex-1 flex justify-center items-center overflow-hidden px-4 w-full h-8 relative">
          {enabled && newsContent ? (
            <div className="absolute inset-0 flex items-center w-full">
              <div className="animate-marquee whitespace-nowrap flex items-center gap-4 text-sm font-medium text-yellow-300 w-full">
                <span className="flex items-center gap-2">
                  <Megaphone className="w-4 h-4" />
                  {newsContent}
                </span>
                {/* Duplicate for seamless feel if we wanted, but standard marquee is fine */}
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
