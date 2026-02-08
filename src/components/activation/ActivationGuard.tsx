// src/components/activation/ActivationGuard.tsx
"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { Lock, CheckCircle, AlertTriangle } from "lucide-react";

export function ActivationGuard({ children }: { children: React.ReactNode }) {
  const [isActivated, setIsActivated] = useState<boolean | null>(null);
  const [activationKey, setActivationKey] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const pathname = usePathname();

  // Skip check for public pages if needed, but for maximum security, check everywhere
  // or at least on admin routes.
  const isPublicRoute = pathname.startsWith("/public") || pathname === "/activate";

  useEffect(() => {
    checkActivation();
  }, []);

  const checkActivation = async () => {
    try {
      const res = await fetch("/api/admin/activate/check");
      const data = await res.json();
      setIsActivated(data.activated);
    } catch (err) {
      console.error("Activation check failed", err);
      // Fail safe: assume not activated if check fails
      setIsActivated(false);
    }
  };

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/admin/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: activationKey, email }),
      });
      const data = await res.json();

      if (data.success) {
        setIsActivated(true);
      } else {
        setError(data.message || "Invalid activation key");
      }
    } catch (err) {
      setError("Failed to verify key");
    } finally {
      setLoading(false);
    }
  };

  // While checking...
  if (isActivated === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="animate-pulse flex flex-col items-center">
          <div className="h-12 w-12 bg-slate-800 rounded-full mb-4"></div>
          <div className="h-4 w-32 bg-slate-800 rounded"></div>
        </div>
      </div>
    );
  }

  // If activated, show app
  if (isActivated) {
    return <>{children}</>;
  }

  // If NOT activated, show lock screen
  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-red-500/10 mb-6 ring-1 ring-red-500/30">
            <Lock className="w-10 h-10 text-red-500" />
          </div>
          <h2 className="text-3xl font-black text-white tracking-tight">
            Activation Required
          </h2>
          <p className="mt-2 text-slate-400">
            This copy of OptiQueue is not activated. Please enter your license key to continue.
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl">
          <form onSubmit={handleActivate} className="space-y-6">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-300 mb-2">
                Account Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="registered@email.com"
                className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500 mb-4"
              />
            </div>

            <div>
              <label htmlFor="key" className="block text-sm font-medium text-slate-300 mb-2">
                License Key
              </label>
              <input
                id="key"
                name="key"
                type="text"
                required
                value={activationKey}
                onChange={(e) => setActivationKey(e.target.value)}
                placeholder="OQ-XXXXXXXXXXXXXXXX"
                className="w-full px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-center tracking-widest uppercase"
              />
            </div>

            {error && (
              <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <p>{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="animate-pulse">Verifying...</span>
              ) : (
                <span className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5" />
                  Activate System
                </span>
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-xs text-slate-500">
              Contact the developer to acquire a license key.
              <br />
              ID: {typeof window !== 'undefined' ? window.location.hostname : 'SERVER'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
