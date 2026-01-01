"use client";

import { useState, useRef, useEffect } from "react";
import { LogOut, User, ChevronDown } from "lucide-react";
import { logoutAction } from "@/app/actions/logout";
import { LogoutSkeleton } from "@/components/auth/logout-skeleton";
import { LoginSettingsDialog } from "@/components/ui/login-settings-dialog";
import type { LoginSettings } from "@/types/login-settings";

interface UserMenuProps {
  userName?: string;
  counterName?: string;
  userId?: number;
  role?: string;
  loginSettings?: LoginSettings;
}

export function UserMenu({ 
  userName = "Administrator", 
  counterName = "Counter 1",
  userId,
  role = "Staff",
  loginSettings
}: UserMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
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

  const handleLogout = async () => {
    if (!userId) {
      console.error("User ID not available");
      return;
    }
    
    setIsLoading(true);
    try {
      await logoutAction(userId);
    } catch (error) {
      console.error("Logout error:", error);
      setIsLoading(false);
    }
  };

  const isAdmin = role === "Administrator";

  if (isLoading) {
    return <LogoutSkeleton />;
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-muted transition-colors border border-border"
        disabled={isLoading}
      >
        <User className="w-4 h-4 text-muted-foreground" />
        <div className="text-left hidden md:block">
          <p className="text-sm font-medium">{userName}</p>
          <p className="text-xs text-muted-foreground">{counterName}</p>
        </div>
        <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 bg-card border border-border rounded-lg shadow-lg overflow-hidden z-50" onClick={(e) => e.stopPropagation()}>
          <div className="px-4 py-3 border-b border-border">
            <p className="text-sm font-medium">{userName}</p>
            <p className="text-xs text-muted-foreground">{counterName}</p>
          </div>
          
          {isAdmin && (
            <div className="px-2 py-2 border-b border-border" onClick={(e) => e.stopPropagation()}>
              <LoginSettingsDialog initial={loginSettings} />
            </div>
          )}
          
          <button
            onClick={handleLogout}
            disabled={isLoading}
            className="w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-muted transition-colors text-left disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <LogOut className="w-4 h-4" />
            <span>{isLoading ? "Logging out..." : "Logout"}</span>
          </button>
        </div>
      )}
    </div>
  );
}