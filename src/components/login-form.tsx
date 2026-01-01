// src/components/auth/login-form.tsx
"use client";

import { useActionState, useState } from "react";
import { credentialsLoginAction } from "@/app/actions/login";

export function LoginForm() {
  const [state, formAction, isPending] = useActionState(credentialsLoginAction, {
    error: undefined,
  });

  if (isPending) {
    return (
      <div className="w-full max-w-md">
        {/* Animated background gradient */}
        <div className="absolute inset-0 -z-10 bg-gradient-to-br from-primary/20 via-transparent to-primary/20 blur-3xl animate-pulse" />

        <div className="space-y-8">
          {/* Animated logo */}
          <div className="flex justify-center">
            <div className="relative w-32 h-10">
              <div className="absolute inset-0 bg-gradient-to-r from-primary/20 via-primary/50 to-primary/20 rounded-lg blur-lg animate-pulse" />
              <div className="relative h-10 bg-muted rounded-lg shimmer" />
            </div>
          </div>

          {/* Title skeleton with shimmer */}
          <div className="space-y-3 text-center">
            <div className="relative h-8 bg-muted rounded-lg overflow-hidden">
              <div className="absolute inset-0 shimmer" />
            </div>
            <div className="relative h-4 w-3/4 bg-muted rounded-lg mx-auto overflow-hidden">
              <div className="absolute inset-0 shimmer" style={{ animationDelay: "0.2s" }} />
            </div>
          </div>

          {/* Form fields skeleton */}
          <div className="space-y-5">
            {/* Email input */}
            <div className="space-y-2.5">
              <div className="relative h-4 w-16 bg-muted rounded overflow-hidden">
                <div className="absolute inset-0 shimmer" style={{ animationDelay: "0.1s" }} />
              </div>
              <div className="relative h-11 bg-muted rounded-lg overflow-hidden border border-border/50">
                <div className="absolute inset-0 shimmer" style={{ animationDelay: "0.2s" }} />
              </div>
            </div>

            {/* Password input */}
            <div className="space-y-2.5">
              <div className="relative h-4 w-20 bg-muted rounded overflow-hidden">
                <div className="absolute inset-0 shimmer" style={{ animationDelay: "0.15s" }} />
              </div>
              <div className="relative h-11 bg-muted rounded-lg overflow-hidden border border-border/50">
                <div className="absolute inset-0 shimmer" style={{ animationDelay: "0.25s" }} />
              </div>
            </div>

            {/* Submit button */}
            <div className="relative h-11 bg-gradient-to-r from-primary/60 to-primary/40 rounded-lg overflow-hidden mt-6">
              <div className="absolute inset-0 shimmer" style={{ animationDelay: "0.3s" }} />
              <div className="absolute inset-0 bg-primary/20 animate-pulse" />
            </div>
          </div>

          {/* Footer links skeleton */}
          <div className="space-y-2.5 text-center">
            <div className="relative h-4 w-40 bg-muted rounded mx-auto overflow-hidden">
              <div className="absolute inset-0 shimmer" style={{ animationDelay: "0.2s" }} />
            </div>
            <div className="relative h-4 w-36 bg-muted rounded mx-auto overflow-hidden">
              <div className="absolute inset-0 shimmer" style={{ animationDelay: "0.25s" }} />
            </div>
          </div>
        </div>

        <style jsx>{`
          @keyframes shimmer {
            0% {
              transform: translateX(-100%);
            }
            100% {
              transform: translateX(100%);
            }
          }

          .shimmer {
            background: linear-gradient(
              90deg,
              rgba(255, 255, 255, 0) 0%,
              rgba(255, 255, 255, 0.2) 50%,
              rgba(255, 255, 255, 0) 100%
            );
            animation: shimmer 2s infinite;
          }
        `}</style>
      </div>
    );
  }

  return (
    <form action={formAction} className="w-full max-w-md space-y-6">
      {/* Your actual login form here */}
      <div className="space-y-4">
        {state.error && (
          <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm animate-in fade-in">
            {state.error}
          </div>
        )}

        <div className="space-y-2">
          <label className="text-sm font-medium">Email</label>
          <input
            type="email"
            name="email"
            placeholder="Enter your email"
            className="w-full px-3 py-2 rounded-lg border border-border bg-background"
            required
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Password</label>
          <input
            type="password"
            name="password"
            placeholder="Enter your password"
            className="w-full px-3 py-2 rounded-lg border border-border bg-background"
            required
          />
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="w-full py-2 rounded-lg bg-primary text-primary-foreground font-medium hover:bg-primary/90 disabled:opacity-50"
        >
          {isPending ? "Logging in..." : "Login"}
        </button>
      </div>
    </form>
  );
}