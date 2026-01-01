// src/components/ui/header-bar.tsx
import { Menu, X } from "lucide-react";
import { UserMenu } from "@/components/ui/user-menu";
import { DisplayModeSelector } from "@/components/ui/display-mode";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { useSidebar } from "@/components/ui/sidebar";
import type { User } from "@prisma/client";
import type { LoginSettings } from "@/types/login-settings";

interface HeaderBarProps {
  currentUser: User | null;
  loginSettings?: LoginSettings;
}

export function HeaderBar({
  currentUser,
  loginSettings,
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
    <header className="sticky top-0 z-40 w-full border-b border-primary/10 bg-gradient-to-r from-background via-background to-background/95 backdrop-blur-md supports-[backdrop-filter]:bg-background/60 shadow-sm">
      <div className="flex h-14 items-center justify-between px-6 gap-4">
        {/* Left: Sidebar Toggle */}
        <button
          type="button"
          onClick={toggle}
          className="inline-flex items-center justify-center rounded-lg p-2 hover:bg-muted/50 transition-colors duration-200 hover:text-primary"
          aria-label={isOpen ? "Close sidebar" : "Open sidebar"}
        >
          {isOpen ? (
            <X className="w-5 h-5" />
          ) : (
            <Menu className="w-5 h-5" />
          )}
        </button>

        {/* Right: Controls & User Menu */}
        <div className="flex items-center gap-2 ml-auto">
          {/* Display Mode Selector */}
          <div className="hidden sm:block">
            <DisplayModeSelector />
          </div>

          {/* Theme Toggle */}
          <ThemeToggle />

          {/* Divider */}
          <div className="w-px h-6 bg-border/50 mx-1" />

          {/* User Menu */}
          <UserMenu 
            userName={displayName} 
            counterName={counterName}
            userId={userId}
            role={role}
            loginSettings={loginSettings}
          />
        </div>
      </div>
    </header>
  );
}