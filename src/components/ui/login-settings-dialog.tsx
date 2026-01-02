// src/components/ui/login-settings-dialog.tsx
"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { saveLoginSettings } from "@/app/actions/login-settings";
import type { LoginSettings } from "@/types/login-settings";

type Props = {
  initial?: LoginSettings;
};

const defaultSettings: LoginSettings = {
  title: "Welcome to OptiQueue",
  description: "Sign in to manage queues, counters, and analytics.",
  backgroundUrl: "https://images.pexels.com/photos/1181400/pexels-photo-1181400.jpeg",
  bannerText: "Smart, real-time queuing for modern schools.",
  loginHeading: "Sign In",
  loginSubtext: "Access your OptiQueue account to manage queues and services",
  feature1Title: "Real-Time Tracking",
  feature1Desc: "Monitor queue positions and wait times instantly across all service counters",
  feature1Icon: "clock",
  feature2Title: "Multi-Counter Management",
  feature2Desc: "Coordinate registrar, cashier, accounting, and other service counters efficiently",
  feature2Icon: "clipboard",
  feature3Title: "Data & Analytics",
  feature3Desc: "Track peak hours, average wait times, and service efficiency metrics",
  feature3Icon: "chart",
  registerHeading: "Create Account",
  registerSubtext: "Join OptiQueue to access our services",
  footerText: "© 2026 OptiQueue. All rights reserved.",
  primaryColor: "#3b82f6",
  accentColor: "#10b981",
};

export function LoginSettingsDialog({ initial }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [settings, setSettings] = useState<LoginSettings>(
    initial ?? defaultSettings
  );
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleChange<K extends keyof LoginSettings>(
    key: K,
    value: LoginSettings[K]
  ) {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSave() {
    setError(null);
    setIsPending(true);
    try {
      await saveLoginSettings(settings);
      setIsOpen(false);
    } catch (error) {
      console.error("Failed to save settings:", error);
      setError("Failed to save settings. Please try again.");
    } finally {
      setIsPending(false);
    }
  }

  const handleClose = () => {
    if (!isPending) {
      setIsOpen(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <button 
          className="w-full flex items-center gap-3 px-4 py-2 text-sm hover:bg-muted/50 transition-colors text-left rounded-md"
          type="button"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <span>Login settings</span>
        </button>
      </DialogTrigger>

      <DialogContent 
        className="sm:max-w-[520px] border-primary/20 shadow-xl"
        onEscapeKeyDown={(e) => {
          if (isPending) {
            e.preventDefault();
          }
        }}
        onPointerDownOutside={(e) => {
          if (isPending) {
            e.preventDefault();
          }
        }}
        onInteractOutside={(e) => {
          if (isPending) {
            e.preventDefault();
          }
        }}
      >
        <DialogHeader>
          <DialogTitle className="text-xl">Customize Login Page</DialogTitle>
          <DialogDescription>
            Personalize the welcome screen with your own title, description, and branding.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-4 max-h-[60vh] overflow-y-auto pr-4">
          <div className="space-y-2">
            <Label htmlFor="login-title" className="text-sm font-semibold">Page Title</Label>
            <Input
              id="login-title"
              value={settings.title}
              onChange={(e) => handleChange("title", e.target.value)}
              disabled={isPending}
              className="bg-muted/50 border-border/50 focus:border-primary/50"
              placeholder="Welcome to OptiQueue"
              type="text"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="login-description" className="text-sm font-semibold">Description</Label>
            <Input
              id="login-description"
              value={settings.description}
              onChange={(e) => handleChange("description", e.target.value)}
              disabled={isPending}
              className="bg-muted/50 border-border/50 focus:border-primary/50"
              placeholder="Sign in to manage queues..."
              type="text"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="login-bg" className="text-sm font-semibold">Background Image URL</Label>
            <Input
              id="login-bg"
              placeholder="https://images.pexels.com/..."
              value={settings.backgroundUrl}
              onChange={(e) => handleChange("backgroundUrl", e.target.value)}
              disabled={isPending}
              className="bg-muted/50 border-border/50 focus:border-primary/50 text-xs"
              type="url"
            />
            {settings.backgroundUrl && (
              <div className="mt-2 rounded-lg overflow-hidden border border-border/50 max-h-32">
                <img 
                  src={settings.backgroundUrl} 
                  alt="Preview" 
                  className="w-full h-32 object-cover" 
                  onError={() => console.log("Image failed to load")}
                />
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="login-banner" className="text-sm font-semibold">Banner Text</Label>
            <Input
              id="login-banner"
              value={settings.bannerText}
              onChange={(e) => handleChange("bannerText", e.target.value)}
              disabled={isPending}
              className="bg-muted/50 border-border/50 focus:border-primary/50"
              placeholder="Smart, real-time queuing for modern schools."
              type="text"
            />
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm border border-destructive/20">
              {error}
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 flex-row justify-end">
          <button
            onClick={handleClose}
            disabled={isPending}
            className="px-4 py-2 rounded-lg border border-border hover:bg-muted transition-colors disabled:opacity-50 text-sm font-medium"
            type="button"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={isPending}
            className="px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50 text-sm font-medium"
            type="button"
          >
            {isPending ? "Saving..." : "Save changes"}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}