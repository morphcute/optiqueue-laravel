// src/components/login-form.tsx
"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import { credentialsLoginAction } from "@/app/actions/login";

interface LoginFormProps {
  primaryColor?: string;
  callbackUrl?: string;
}

export function LoginForm({
  primaryColor = "#3b82f6",
  callbackUrl = "/auth/redirect",
}: LoginFormProps) {
  const [state, formAction, pending] = useActionState(
    credentialsLoginAction,
    { error: undefined }
  );

  const [loginType, setLoginType] = useState<"email" | "username">("email");

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && (
        <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
          <p className="text-sm text-red-600 dark:text-red-400">
            {state.error}
          </p>
        </div>
      )}

      {/* Toggle Switch */}
      <div className="flex items-center justify-center gap-2 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg">
        <button
          type="button"
          onClick={() => setLoginType("email")}
          disabled={pending}
          className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-semibold transition-all duration-300 ${
            loginType === "email"
              ? "bg-white dark:bg-gray-700 shadow-md transform scale-[1.02]"
              : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
          }`}
          style={
            loginType === "email"
              ? { color: primaryColor }
              : undefined
          }
        >
          Email
        </button>
        <button
          type="button"
          onClick={() => setLoginType("username")}
          disabled={pending}
          className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-semibold transition-all duration-300 ${
            loginType === "username"
              ? "bg-white dark:bg-gray-700 shadow-md transform scale-[1.02]"
              : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
          }`}
          style={
            loginType === "username"
              ? { color: primaryColor }
              : undefined
          }
        >
          Username
        </button>
      </div>

      <div className="space-y-2 group">
        <Label htmlFor="identifier" className="text-xs font-semibold text-gray-500 uppercase tracking-wider group-focus-within:text-primary transition-colors">
          {loginType === "email" ? "Email Address" : "Username"}
        </Label>
        <div className="relative">
          <Input
            id="identifier"
            name="identifier"
            type={loginType === "email" ? "email" : "text"}
            placeholder={
              loginType === "email"
                ? "student@university.edu"
                : "Enter your username"
            }
            required
            disabled={pending}
            className="h-12 bg-gray-50 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700 focus:ring-2 focus:ring-offset-0 focus:border-transparent transition-all pl-4"
          />
        </div>
      </div>

      <div className="space-y-2 group">
        <div className="flex items-center justify-between">
          <Label htmlFor="password" className="text-xs font-semibold text-gray-500 uppercase tracking-wider group-focus-within:text-primary transition-colors">Password</Label>
          <Link
            href="/forgot-password"
            className="text-xs font-semibold hover:underline opacity-80 hover:opacity-100 transition-opacity"
            style={{ color: primaryColor }}
          >
            Forgot password?
          </Link>
        </div>
        <div className="relative">
          <Input
            id="password"
            name="password"
            type="password"
            placeholder="••••••••"
            required
            disabled={pending}
            className="h-12 bg-gray-50 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700 focus:ring-2 focus:ring-offset-0 focus:border-transparent transition-all pl-4"
          />
        </div>
      </div>

      {/* Hidden fields for server action */}
      <input type="hidden" name="loginType" value={loginType} />
      <input type="hidden" name="callbackUrl" value={callbackUrl} />

      <Button
        type="submit"
        className="w-full h-12 text-base font-bold shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 rounded-xl"
        disabled={pending}
        style={{ backgroundColor: primaryColor }}
      >
        {pending ? (
          <span className="flex items-center gap-2">
            <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Signing in...
          </span>
        ) : "Sign in"}
      </Button>
    </form>
  );
}