// ===========================================
// FILE 2: src/app/register/page.client.tsx
// ===========================================
"use client";

import { type ReactElement } from "react";
import Link from "next/link";
import { RegistrationForm } from "@/components/registration-form";
import type { RegisterSettings } from "./page";
import { registerAction } from "./actions";
import { ThemeToggle } from "@/components/ui/theme-toggle";

const iconMap: Record<string, ReactElement> = {
  clock: (
    <svg
      className="w-5 h-5 text-white"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  ),
  clipboard: (
    <svg
      className="w-5 h-5 text-white"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
      />
    </svg>
  ),
  chart: (
    <svg
      className="w-5 h-5 text-white"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
      />
    </svg>
  ),
  users: (
    <svg
      className="w-5 h-5 text-white"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
      />
    </svg>
  ),
};

export default function RegisterClient({ settings }: { settings: RegisterSettings }) {


  return (
    <div className="relative min-h-screen flex items-center justify-center px-4 py-12">
      {/* Dark/Light Mode Toggle - Absolute Position */}
      <div className="absolute top-4 right-4 z-50">
        <ThemeToggle />
      </div>

      {/* Background and overlay */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${settings.backgroundUrl})` }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-blue-900/85 via-slate-900/80 to-gray-900/90" />
      </div>

      {/* Grid pattern */}
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAwIDEwIEwgNDAgMTAgTSAxMCAwIEwgMTAgNDAgTSAwIDIwIEwgNDAgMjAgTSAyMCAwIEwgMjAgNDAgTSAwIDMwIEwgNDAgMzAgTSAzMCAwIEwgMzAgNDAiIGZpbGw9Im5vbmUiIHN0cm9rZT0id2hpdGUiIHN0cm9rZS1vcGFjaXR5PSIwLjAzIiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjZ3JpZCkiLz48L3N2Zz4=')] opacity-40" />

      <div className="relative z-10 w-full max-w-lg mx-auto flex flex-col items-center justify-center min-h-[calc(100vh-2rem)]">
        {/* REMOVED LOGO HEADER AS REQUESTED */}
        
        {/* Registration Form Card */}
        <div className="w-full">
          <div className="backdrop-blur-xl bg-white/95 dark:bg-gray-900/95 rounded-2xl border border-gray-200/50 shadow-2xl overflow-hidden">
            <div className="p-8">
              <div className="space-y-2 mb-6 text-center">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  {settings.registerHeading || "Student Registration"}
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Enter your details below to create your account
                </p>
              </div>

              <RegistrationForm 
                registerAction={registerAction}
                primaryColor={settings.primaryColor}
                accentColor={settings.accentColor}
              />

              <div className="mt-8 pt-6 border-t border-gray-100 dark:border-gray-800">
                <div className="flex items-center justify-center gap-2 text-sm">
                  <span className="text-gray-600 dark:text-gray-400">
                    Already have an account?
                  </span>
                  <Link
                    href="/"
                    className="font-bold hover:underline transition-colors"
                    style={{ color: settings.primaryColor }}
                  >
                    Sign in here
                  </Link>
                </div>
                <p className="text-center text-xs text-gray-400 dark:text-gray-500 mt-4 font-medium">
                  {settings.footerText}
                </p>
              </div>
            </div>
          </div>

          <p className="mt-8 text-center text-sm text-white/80 font-medium bg-black/20 p-2 rounded-lg backdrop-blur-sm">
            {settings.bannerText}
          </p>
        </div>
      </div>
    </div>
  );
}
