"use client";

import { useEffect, useState } from "react";
import { LoginSkeleton } from "@/components/auth/login-skeleton";

export function DashboardLoader({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
    }, 5000);

    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return <LoginSkeleton />;
  }

  return <>{children}</>;
}