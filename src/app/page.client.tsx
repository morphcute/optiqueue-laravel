// src/app/page.client.tsx
"use client";

import { useEffect, useState, type ReactElement } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { LoginForm } from "@/components/login-form";
import { FcGoogle } from "react-icons/fc";
import Link from "next/link";
import type { LoginSettings } from "./page";
import { googleSignInAction } from "./actions/google-signin";
import { signOut, useSession } from "next-auth/react";
import { motion } from "framer-motion";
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
};

export default function HomeClient({ settings }: { settings: LoginSettings }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { status } = useSession();

  const [showNotRegistered, setShowNotRegistered] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const error = searchParams.get("error");
    setShowNotRegistered(error === "not_registered");
    setAuthError(error && error !== "not_registered" ? error : null);
  }, [searchParams]);

  const handleCloseNotRegistered = () => {
    setShowNotRegistered(false);
    const url = new URL(window.location.href);
    url.searchParams.delete("error");
    router.replace(url.toString());
  };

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

  // Default to /auth/redirect if no callbackUrl is provided
  const callbackUrl =
    searchParams.get("callbackUrl") || "/auth/redirect";

  const authErrorMessage = (() => {
    if (!authError) return null;
    if (authError === "UserNotFound") {
      return "Your account is signed in, but it isn't linked in OptiQueue. Please sign out and sign in with a registered account, or contact your administrator.";
    }
    if (authError === "NoSession") {
      return "Your session expired. Please sign in again.";
    }
    if (authError === "RedirectError") {
      return "We couldn't complete the sign-in redirect. Please try again.";
    }
    if (authError === "AuthenticationError") {
      return "Authentication failed. Please try again.";
    }
    return "Sign-in error. Please try again.";
  })();

  return (
    <>
      {/* Not registered dialog */}
      {showNotRegistered && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40">
          <div className="w-full max-w-sm rounded-lg bg-white p-6 shadow-xl dark:bg-gray-900">
            <h3 className="text-lg font-semibold text-red-600">
              User is not registered
            </h3>
            <p className="mt-2 text-sm text-gray-700 dark:text-gray-300">
              This Google account is not registered in OptiQueue. Please use a
              registered email address or contact your administrator for access.
            </p>
            <div className="mt-4 flex justify-end">
              <Button onClick={handleCloseNotRegistered}>Close</Button>
            </div>
          </div>
        </div>
      )}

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
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAwIDEwIEwgNDAgMTAgTSAxMCAwIEwgMTAgNDAgTSAwIDIwIEwgNDAgMjAgTSAyMCAwIEwgMjAgNDAgTSAwIDMwIEwgNDAgMzAgTSAzMCAwIEwgMzAgNDAiIGZpbGw9Im5vbmUiIHN0cm9rZT0id2hpdGUiIHN0cm9rZS1vcGFjaXR5PSIwLjAzIiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjZ3JpZCkiLz48L3N2Zz4=')] opacity-30" />

        <div className="relative z-10 w-full max-w-6xl grid lg:grid-cols-2 gap-12 items-center">
          {/* Left side */}
          <div className="hidden lg:block text-white space-y-8">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="space-y-8"
            >
              <div className="flex items-center gap-6">
                <div className="flex flex-col space-y-2">
                  <h1 className="text-6xl font-bold tracking-tight text-white drop-shadow-sm">
                    Welcome to
                  </h1>
                  <h1 className="text-6xl font-bold tracking-tight text-white drop-shadow-sm">
                    OptiQueue
                  </h1>
                </div>
                <div
                  className="w-36 h-36 rounded-3xl flex items-center justify-center shadow-2xl backdrop-blur-md bg-gradient-to-br from-white/20 to-white/5 border border-white/20 ring-1 ring-white/30"
                >
                  {settings.logoUrl ? (
                    <img
                      src={settings.logoUrl}
                      alt="Logo"
                      className="w-24 h-24 rounded-xl object-contain drop-shadow-lg"
                    />
                  ) : (
                    <svg
                      className="w-20 h-20 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                      />
                    </svg>
                  )}
                </div>
              </div>

              <p className="text-2xl text-blue-50/90 leading-relaxed font-light max-w-lg">
                {settings.description}
              </p>
            </motion.div>

            <div className="space-y-5 pt-4">
              {features.map((feature, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.5, delay: idx * 0.1 + 0.2 }}
                  className="flex items-start gap-4 p-5 bg-white/5 hover:bg-white/10 backdrop-blur-sm rounded-2xl border border-white/10 transition-colors"
                >
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 shadow-inner"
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
                    <p className="text-blue-100/80 text-sm leading-relaxed">
                      {feature.desc}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Right side */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="w-full"
          >
            <Card className="backdrop-blur-xl bg-white/90 dark:bg-gray-950/90 border-white/20 dark:border-gray-800 shadow-2xl overflow-hidden">
              <CardHeader className="space-y-2 text-center pb-8 pt-8">
                <CardTitle className="text-3xl font-bold text-gray-900 dark:text-white tracking-tight">
                  {settings.loginHeading}
                </CardTitle>
                <CardDescription className="text-base font-medium text-gray-500 dark:text-gray-400">
                  {settings.loginSubtext}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-6 px-8">
                {authErrorMessage && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900/40 dark:bg-red-950/40 dark:text-red-200"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <p className="leading-relaxed font-medium">{authErrorMessage}</p>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-8 text-red-700 hover:text-red-900 hover:bg-red-100"
                          onClick={() => {
                            const url = new URL(window.location.href);
                            url.searchParams.delete("error");
                            router.replace(url.toString());
                          }}
                        >
                          Dismiss
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                )}
                {/* Google Sign In */}
                <form action={googleSignInAction}>
                  <input
                    type="hidden"
                    name="callbackUrl"
                    value={callbackUrl}
                  />
                  <Button
                    type="submit"
                    variant="outline"
                    className="w-full h-12 flex items-center justify-center gap-3 text-base font-semibold hover:bg-gray-50 dark:hover:bg-gray-800 border-2 rounded-xl transition-all hover:border-gray-300 dark:hover:border-gray-600"
                  >
                    <FcGoogle className="h-5 w-5" />
                    <span>Continue with Google</span>
                  </Button>
                </form>

                {/* Divider */}
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-gray-200 dark:border-gray-800" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-white dark:bg-gray-950 px-2 text-gray-500 font-medium">
                      Or continue with
                    </span>
                  </div>
                </div>

                {/* Credentials login */}
                <LoginForm 
                  primaryColor={settings.primaryColor} 
                  callbackUrl={callbackUrl}
                />
              </CardContent>

              <CardFooter className="flex flex-col gap-6 border-t border-gray-100 dark:border-gray-800 pt-8 pb-8 bg-gray-50/50 dark:bg-gray-900/50">
                <div className="flex items-center justify-center gap-2 text-sm">
                  <span className="text-gray-600 dark:text-gray-400">
                    Don&apos;t have an account?
                  </span>
                  <Link
                    href="/register"
                    className="font-bold hover:underline transition-colors"
                    style={{ color: settings.primaryColor }}
                  >
                    Register as a student
                  </Link>
                </div>

                <p className="text-center text-xs text-gray-400 dark:text-gray-500 font-medium">
                  {settings.footerText}
                </p>
              </CardFooter>
            </Card>

            <p className="lg:hidden mt-8 text-center text-sm text-white/80 font-medium bg-black/20 p-2 rounded-lg backdrop-blur-sm">
              {settings.bannerText}
            </p>
          </motion.div>
        </div>
      </div>
    </>
  );
}
