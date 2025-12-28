"use client";

import { useState, useRef, useEffect } from "react";
import { Monitor, Users, ListChecks, ChevronDown } from "lucide-react";
import { useRouter } from "next/navigation";

export function DisplayModeSelector() {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedMode, setSelectedMode] = useState<"users" | "queue">("queue");
  const menuRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleModeChange = (mode: "users" | "queue") => {
    setSelectedMode(mode);
    setIsOpen(false);
    
    // Navigate to the appropriate view
    if (mode === "users") {
      router.push("/call/window");
    } else {
      router.push("/call/queue");
    }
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
            onClick={() => handleModeChange("users")}
            className={`w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-muted transition-colors text-left ${
              selectedMode === "users" ? "bg-muted" : ""
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Display Users View</span>
          </button>
          <button
            onClick={() => handleModeChange("queue")}
            className={`w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-muted transition-colors text-left ${
              selectedMode === "queue" ? "bg-muted" : ""
            }`}
          >
            <ListChecks className="w-4 h-4" />
            <span>Display Queue View</span>
          </button>
        </div>
      )}
    </div>
  );
}
