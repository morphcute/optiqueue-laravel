// src/components/ui/header-bar.tsx
"use client";

import { 
  PanelLeftClose, 
  PanelLeftOpen, 
} from "lucide-react";
import { UserMenu } from "@/components/ui/user-menu";
import { ThemeColorPicker } from "@/components/ui/theme-color-picker";
import { useSidebar } from "@/components/ui/sidebar";
import { DisplayModeSelector } from "@/components/ui/display-mode";
import type { User } from "@prisma/client";
import { Button } from "@/components/ui/button";

interface HeaderBarProps {
  currentUser: User | null;
}

export function HeaderBar({
  currentUser,
}: HeaderBarProps) {
  const { isOpen, toggle } = useSidebar();
  const displayName = currentUser ? currentUser.Name : "Guest";
  const role = currentUser?.Role ?? "";
  const userId = currentUser?.UserID;

  const counterName =
    role === "Staff" && currentUser
      ? `Counter ${currentUser.AssignedCounterID || "-"}`
      : "";

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/80 backdrop-blur-xl transition-colors duration-300">
      <div className="flex h-16 items-center justify-between px-4 md:px-6 gap-4">
        {/* Left: Sidebar Toggle & Title/Breadcrumb */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={toggle}
            className="inline-flex items-center justify-center rounded-lg p-2 hover:bg-accent hover:text-accent-foreground transition-colors text-muted-foreground"
            aria-label={isOpen ? "Close sidebar" : "Open sidebar"}
          >
            {isOpen ? <PanelLeftClose className="w-5 h-5" /> : <PanelLeftOpen className="w-5 h-5" />}
          </button>
          
          <div className="hidden md:flex items-center text-sm font-medium text-muted-foreground">
            <span className="text-foreground">Admin</span>
            <span className="mx-2">/</span>
            <span>Dashboard</span>
          </div>
        </div>

        {/* Right: Controls & User Menu */}
        <div className="flex items-center gap-2 ml-auto">
          
          {/* Display Mode Selector */}
          <div className="hidden sm:block">
            <DisplayModeSelector />
          </div>
          
          {/* Theme Color Picker */}
          <ThemeColorPicker />

          {/* Divider */}
          <div className="w-px h-6 bg-border mx-1" />

          {/* User Menu */}
          <UserMenu 
            userName={displayName} 
            counterName={counterName}
            userId={userId}
            role={role}
          />
        </div>
      </div>
    </header>
  );
}