// ===========================================
// FILE 2: src/app/register/page.client.tsx
// ===========================================
"use client";

import { type ReactElement } from "react";
import Link from "next/link";
import { RegistrationForm } from "@/components/registration-form";
import type { RegisterSettings } from "./page";
import { registerAction } from "./actions";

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
  const features = [
    {
      title: settings.feature1Title,
      desc: settings.feature1Desc,
      icon: settings.feature1Icon,
    },
    {
      title: settings.feature2Title,
      desc: settings.feature2Desc,
      icon: settings.feature2Icon,
    },
    {
      title: settings.feature3Title,
      desc: settings.feature3Desc,
      icon: settings.feature3Icon,
    },
  ];

  return (
    <div className="relative min-h-screen flex items-center justify-center px-4 py-12">
      {/* Background and overlay */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${settings.backgroundUrl})` }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-blue-900/85 via-slate-900/80 to-gray-900/90" />
      </div>

      {/* Grid pattern */}
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAwIDEwIEwgNDAgMTAgTSAxMCAwIEwgMTAgNDAgTSAwIDIwIEwgNDAgMjAgTSAyMCAwIEwgMjAgNDAgTSAwIDMwIEwgNDAgMzAgTSAzMCAwIEwgMzAgNDAiIGZpbGw9Im5vbmUiIHN0cm9rZT0id2hpdGUiIHN0cm9rZS1vcGFjaXR5PSIwLjAzIiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjZ3JpZCkiLz48L3N2Zz4=')] opacity-40" />

      <div className="relative z-10 w-full max-w-6xl grid lg:grid-cols-2 gap-12 items-center">
        {/* Left side - Branding & Features */}
        <div className="hidden lg:block text-white space-y-8">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg"
                style={{ backgroundColor: settings.primaryColor }}
              >
                {iconMap.users}
              </div>
              <h1 className="text-4xl font-bold">{settings.title}</h1>
            </div>

            <p className="text-xl text-blue-100 leading-relaxed">
              {settings.description}
            </p>
          </div>

          <div className="space-y-5 pt-4">
            {features.map((feature, idx) => (
              <div
                key={idx}
                className="flex items-start gap-4 p-5 bg-white/10 backdrop-blur-sm rounded-xl border border-white/20"
              >
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 mt-1"
                  style={{
                    backgroundColor:
                      idx === 0
                        ? settings.primaryColor
                        : idx === 1
                        ? settings.accentColor
                        : "#a855f7",
                  }}
                >
                  {iconMap[feature.icon] || iconMap.clock}
                </div>
                <div>
                  <h3 className="font-semibold text-lg mb-1">
                    {feature.title}
                  </h3>
                  <p className="text-blue-200 text-sm leading-relaxed">
                    {feature.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 p-6 bg-white/5 backdrop-blur-sm rounded-xl border border-white/10">
            <p className="text-sm text-blue-100 leading-relaxed">
              <span className="font-semibold text-white">💡 Quick Tip:</span>{" "}
              {settings.bannerText}
            </p>
          </div>
        </div>

        {/* Right side - Registration Form */}
        <div className="w-full">
          <div className="backdrop-blur-xl bg-white/95 dark:bg-gray-900/95 rounded-2xl border border-gray-200/50 shadow-2xl">
            <div className="p-8">
              <div className="space-y-2 mb-8">
                <div className="flex items-center gap-2 mb-4">
                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center"
                    style={{ backgroundColor: settings.primaryColor }}
                  >
                    <svg
                      className="w-6 h-6 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"
                      />
                    </svg>
                  </div>
                  <h2 className="text-3xl font-bold text-gray-900 dark:text-white">
                    {settings.registerHeading}
                  </h2>
                </div>
                <p className="text-base text-gray-600 dark:text-gray-400">
                  {settings.registerSubtext}
                </p>
              </div>

              <RegistrationForm 
                registerAction={registerAction}
                primaryColor={settings.primaryColor}
                accentColor={settings.accentColor}
              />

              <div className="mt-8 pt-6 border-t">
                <div className="flex items-center justify-center gap-2 text-sm">
                  <span className="text-gray-600 dark:text-gray-400">
                    Already have an account?
                  </span>
                  <Link
                    href="/"
                    className="font-semibold hover:underline"
                    style={{ color: settings.primaryColor }}
                  >
                    Sign in here
                  </Link>
                </div>
                <p className="text-center text-xs text-gray-500 dark:text-gray-400 mt-4">
                  {settings.footerText}
                </p>
              </div>
            </div>
          </div>

          <p className="lg:hidden mt-6 text-center text-sm text-white/90">
            {settings.bannerText}
          </p>
        </div>
      </div>
    </div>
  );
}