// src/components/ui/header-bar.tsx
"use client";

import { UserMenu } from "@/components/ui/user-menu";
import { DisplayModeSelector } from "@/components/ui/display-mode";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Menu, X } from "lucide-react";

interface HeaderBarProps {
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
}

export function HeaderBar({ sidebarOpen, onToggleSidebar }: HeaderBarProps) {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex h-14 items-center justify-between px-6 gap-3">
        {/* Left: sidebar toggle */}
        <button
          type="button"
          onClick={onToggleSidebar}
          className="inline-flex items-center justify-center rounded-md p-2 hover:bg-muted"
        >
          {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>

        {/* Right: existing controls */}
        <div className="flex items-center gap-3 ml-auto">
          <DisplayModeSelector />
          <ThemeToggle />
          <UserMenu userName="Administrator" counterName="Counter 1" />
        </div>
      </div>
    </header>
  );
}
