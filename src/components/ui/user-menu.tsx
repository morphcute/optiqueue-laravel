//src/components/ui/user-menu.tsx
"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { LogOut, User, ChevronDown, Settings } from "lucide-react";
import { logoutAction } from "@/app/actions/logout";
import { LogoutSkeleton } from "@/components/auth/logout-skeleton";

interface UserMenuProps {
  userName?: string;
  counterName?: string;
  userId?: number;
  role?: string;
}
 
export function UserMenu({ 
  userName = "Administrator", 
  counterName = "Counter 1",
  userId,
  role = "Staff",
}: UserMenuProps) {
  const router = useRouter();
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
      console.error("User ID is not available");
      return;
    }
    
    setIsLoading(true);
    
    try {
      await logoutAction(userId);
    } catch (error: any) {
      // NEXT_REDIRECT is expected - it means the redirect is happening successfully
      if (error?.message?.includes('NEXT_REDIRECT')) {
        console.log('✅ Redirecting after logout...');
        return;
      }
      
      // Only handle actual errors
      console.error("❌ Logout error:", error);
      setIsLoading(false);
      alert('Logout failed. Please try again.');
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
        <div className="absolute right-0 mt-2 w-56 bg-card border border-border rounded-lg shadow-lg overflow-hidden z-50">
          <div className="px-4 py-3 border-b border-border">
            <p className="text-sm font-medium">{userName}</p>
            <p className="text-xs text-muted-foreground">{counterName}</p>
          </div>
          
          {isAdmin && (
            <div className="border-b border-border">
              <button
                onClick={() => {
                  router.push("/settings/login");
                  setIsOpen(false);
                }}
                className="w-full flex items-center gap-3 px-4 py-2 text-sm hover:bg-muted/50 transition-colors text-left"
              >
                <Settings className="w-4 h-4" />
                <span>Login Settings</span>
              </button>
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