// src/hooks/use-logout.ts
"use client";

import { useState } from "react";
import { logoutAction } from "@/app/actions/logout";

export function useLogout() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const logout = async (userId: number) => {
    if (!userId) {
      setError("User ID is required");
      return;
    }

    setIsLoading(true);
    setError(null);
    
    try {
      await logoutAction(userId);
      // If we reach here without redirect, something went wrong
    } catch (err: any) {
      // NEXT_REDIRECT is expected and means logout was successful
      if (err?.message?.includes('NEXT_REDIRECT')) {
        console.log('✅ Logout successful, redirecting...');
        return;
      }
      
      // Actual error occurred
      console.error("❌ Logout error:", err);
      setError(err?.message || "Logout failed");
      setIsLoading(false);
    }
  };

  return { logout, isLoading, error };
}