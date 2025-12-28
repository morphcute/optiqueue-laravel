"use client";

import { UserMenu } from "@/components/layout/user-menu";
import { DisplayModeSelector } from "@/components/layout/display-mode";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export function HeaderBar() {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex h-14 items-center justify-end px-6 gap-3">
        <DisplayModeSelector />
        <ThemeToggle />
        <UserMenu userName="Administrator" counterName="Counter 1" />
      </div>
    </header>
  );
}
