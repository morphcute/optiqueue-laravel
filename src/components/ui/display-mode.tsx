"use client";

import { useState, useRef, useEffect } from "react";
import { Monitor, Users, ListChecks, ChevronDown, Activity } from "lucide-react";

export function DisplayModeSelector() {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleDisplayUsers = () => {
    window.open("/display/users-ticket", "_blank");
    setIsOpen(false);
  };

  const handleDisplayQueue = () => {
    window.open("/display/queue", "_blank");
    setIsOpen(false);
  };

  const handleDisplayQueueStatus = () => {
    window.open("/public-queue", "_blank");
    setIsOpen(false);
  };

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-muted transition-colors border border-border"
      >
        <Monitor className="w-4 h-4 text-muted-foreground" />
        <span className="text-sm font-medium hidden md:inline">Display Mode</span>
        <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 bg-card border border-border rounded-lg shadow-lg overflow-hidden z-50">
          <button
            onClick={handleDisplayUsers}
            className="w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-muted transition-colors text-left"
          >
            <Users className="w-4 h-4" />
            <div className="flex flex-col">
              <span>Display Users View</span>
              <span className="text-xs text-muted-foreground">Opens in new tab</span>
            </div>
          </button>
          <button
            onClick={handleDisplayQueue}
            className="w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-muted transition-colors text-left border-t border-border"
          >
            <ListChecks className="w-4 h-4" />
            <div className="flex flex-col">
              <span>Display Queue View</span>
              <span className="text-xs text-muted-foreground">Opens in new tab</span>
            </div>
          </button>
          <button
            onClick={handleDisplayQueueStatus}
            className="w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-muted transition-colors text-left border-t border-border"
          >
            <Activity className="w-4 h-4" />
            <div className="flex flex-col">
              <span>Display Queue Status</span>
              <span className="text-xs text-muted-foreground">Opens in new tab</span>
            </div>
          </button>
        </div>
      )}
    </div>
  );
}