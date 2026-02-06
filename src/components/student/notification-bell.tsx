"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Bell } from "lucide-react";
import useSWR from "swr";
import Link from "next/link";

type Notification = {
  id: string;
  type: "chat" | "queue";
  title: string;
  message: string;
  link: string;
  time: string;
  priority?: "high" | "normal";
};

const fetcher = (url: string) => fetch(url).then((res) => res.json());

export function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  
  // Poll every 10 seconds
  const { data } = useSWR("/api/student/notifications", fetcher, {
    refreshInterval: 10000,
  });

  const notifications: Notification[] = data?.notifications || [];
  const hasUnread = notifications.length > 0;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <Button 
        variant="ghost" 
        size="icon" 
        className={`relative h-9 w-9 sm:h-10 sm:w-10 rounded-full transition-all duration-300 ${isOpen ? 'bg-indigo-100 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`}
        onClick={() => setIsOpen(!isOpen)}
      >
        <Bell className={`h-4 w-4 sm:h-5 sm:w-5 transition-transform duration-300 ${isOpen ? 'rotate-12 scale-110' : ''}`} />
        {hasUnread && (
          <span className="absolute right-2 top-2 h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full bg-red-500 ring-2 ring-white dark:ring-slate-950 animate-pulse shadow-sm shadow-red-500/50" />
        )}
      </Button>

      <div className={`absolute right-0 top-full mt-2 sm:mt-4 w-[85vw] sm:w-96 transform transition-all duration-300 origin-top-right z-50 ${isOpen ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 -translate-y-2 pointer-events-none'}`}>
        <div className="rounded-2xl border border-white/20 bg-white/80 backdrop-blur-2xl shadow-2xl dark:border-slate-800/50 dark:bg-slate-950/80 overflow-hidden ring-1 ring-black/5 dark:ring-white/5">
          {/* Header with gradient */}
          <div className="flex items-center justify-between border-b border-slate-100/50 bg-gradient-to-r from-slate-50/50 to-indigo-50/30 p-3 sm:p-4 dark:border-slate-800/50 dark:from-slate-900/50 dark:to-indigo-950/30">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-white dark:bg-slate-800 shadow-sm border border-slate-100 dark:border-slate-700">
                <Bell className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-indigo-600 dark:text-indigo-400" />
              </div>
              <h4 className="font-bold text-xs sm:text-sm text-slate-800 dark:text-slate-100">Notifications</h4>
            </div>
            {notifications.length > 0 && (
              <span className="rounded-full bg-indigo-100 px-1.5 sm:px-2 py-0.5 text-[10px] font-bold text-indigo-600 dark:bg-indigo-900/50 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800">
                {notifications.length} new
              </span>
            )}
          </div>

          <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-50 dark:bg-slate-900/50">
                  <Bell className="h-8 w-8 text-slate-300 dark:text-slate-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">All caught up!</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">No new notifications for now.</p>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-slate-100/50 dark:divide-slate-800/50">
                {notifications.map((notif) => (
                  <Link 
                    key={notif.id} 
                    href={notif.link}
                    onClick={() => setIsOpen(false)}
                    className={`block p-4 transition-all hover:bg-slate-50/80 dark:hover:bg-slate-900/50 relative overflow-hidden group ${
                      notif.priority === "high" ? "bg-red-50/30 dark:bg-red-900/10" : ""
                    }`}
                  >
                    {/* Hover highlight effect */}
                    <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/0 via-indigo-500/0 to-indigo-500/0 group-hover:from-indigo-500/5 group-hover:via-indigo-500/0 group-hover:to-indigo-500/0 transition-all duration-500" />
                    
                    <div className="flex items-start gap-4 relative z-10">
                      <div className={`mt-1 h-2.5 w-2.5 flex-shrink-0 rounded-full ring-4 ring-white dark:ring-slate-950 shadow-sm ${
                        notif.type === "chat" ? "bg-blue-500 shadow-blue-500/30" : 
                        notif.priority === "high" ? "bg-red-500 shadow-red-500/30" : "bg-emerald-500 shadow-emerald-500/30"
                      }`} />
                      <div className="flex-1 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-bold text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                            {notif.title}
                          </p>
                          <span className="text-[10px] font-medium text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded-md">
                            {new Date(notif.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                          {notif.message}
                        </p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
          
          {/* Footer */}
          {notifications.length > 0 && (
             <div className="border-t border-slate-100/50 bg-slate-50/50 p-2 text-center dark:border-slate-800/50 dark:bg-slate-900/50">
               <Button variant="ghost" size="sm" className="h-7 text-[10px] text-slate-500 hover:text-indigo-600 dark:text-slate-400 w-full">
                 Mark all as read
               </Button>
             </div>
          )}
        </div>
      </div>
    </div>
  );
}
