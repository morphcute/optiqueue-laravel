// src/components/login-form.tsx
"use client";

import { useActionState } from "react";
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

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && (
        <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
          <p className="text-sm text-red-600 dark:text-red-400">
            {state.error}
          </p>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          name="email"
          type="email"
          placeholder="student@university.edu"
          required
          disabled={pending}
          className="h-11"
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="password">Password</Label>
          <Link
            href="/forgot-password"
            className="text-sm font-medium hover:underline"
            style={{ color: primaryColor }}
          >
            Forgot password?
          </Link>
        </div>
        <Input
          id="password"
          name="password"
          type="password"
          placeholder="••••••••"
          required
          disabled={pending}
          className="h-11"
        />
      </div>

      {/* Hidden fields for server action */}
      <input type="hidden" name="callbackUrl" value={callbackUrl} />

      <Button
        type="submit"
        className="w-full h-11 text-base font-medium"
        disabled={pending}
        style={{ backgroundColor: primaryColor }}
      >
        {pending ? "Signing in..." : "Sign in"}
      </Button>
    </form>
  );
}
