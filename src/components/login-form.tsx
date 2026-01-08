// src/components/login-form.tsx
"use client";

import { useFormState, useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import { credentialsLoginAction } from "@/app/actions/login";

interface LoginFormProps {
  primaryColor?: string;
  callbackUrl?: string;
}

function SubmitButton({ isLoading, primaryColor }: { isLoading: boolean; primaryColor: string }) {
  const { pending } = useFormStatus();
  
  return (
    <Button
      type="submit"
      className="w-full h-11 text-base font-medium"
      disabled={isLoading || pending}
      style={{ backgroundColor: primaryColor }}
    >
      {isLoading || pending ? "Signing in..." : "Sign in"}
    </Button>
  );
}

export function LoginForm({
  primaryColor = "#3b82f6",
  callbackUrl = "/auth/redirect",
}: LoginFormProps) {
  const [state, formAction] = useFormState(credentialsLoginAction, {});

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && (
        <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
          <p className="text-sm text-red-600 dark:text-red-400">{state.error}</p>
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
          className="h-11"
        />
      </div>

      {/* Hidden field for callback URL */}
      <input type="hidden" name="callbackUrl" value={callbackUrl} />

      <SubmitButton isLoading={false} primaryColor={primaryColor} />
    </form>
  );
}