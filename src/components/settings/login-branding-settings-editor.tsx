"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ImageUpload } from "@/components/ui/image-upload";
import type { LoginSettings } from "@/types/login-settings";
import { LoginPreviewCard } from "@/components/settings/branding-previews/LoginPreviewCard";
import { TicketPreviewCard } from "@/components/settings/branding-previews/TicketPreviewCard";
import { Eye, Save, RotateCcw } from "lucide-react";

type Props = {
  initialSettings: LoginSettings;
};

function normalizeSettings(s: LoginSettings): LoginSettings {
  return {
    ...s,
    logoUrl: s.logoUrl?.trim() || null,
    kioskBannerUrl: s.kioskBannerUrl?.trim() || null,
    faviconUrl: s.faviconUrl?.trim() || null,
    title: s.title.trim(),
    welcomeTitle: s.welcomeTitle.trim(),
    description: s.description.trim(),
    backgroundUrl: s.backgroundUrl.trim(),
    bannerText: s.bannerText.trim(),
    loginHeading: s.loginHeading.trim(),
    loginSubtext: s.loginSubtext.trim(),
    feature1Title: s.feature1Title.trim(),
    feature1Desc: s.feature1Desc.trim(),
    feature1Icon: s.feature1Icon.trim(),
    feature2Title: s.feature2Title.trim(),
    feature2Desc: s.feature2Desc.trim(),
    feature2Icon: s.feature2Icon.trim(),
    feature3Title: s.feature3Title.trim(),
    feature3Desc: s.feature3Desc.trim(),
    feature3Icon: s.feature3Icon.trim(),
    registerHeading: s.registerHeading.trim(),
    registerSubtext: s.registerSubtext.trim(),
    footerText: s.footerText.trim(),
    primaryColor: s.primaryColor.trim(),
    accentColor: s.accentColor.trim(),
    kioskTitle: s.kioskTitle.trim(),
    kioskWelcomeText: s.kioskWelcomeText.trim(),
    kioskWelcomeSubtext: s.kioskWelcomeSubtext.trim(),
    ticketHeaderLine1: s.ticketHeaderLine1.trim(),
    ticketHeaderLine2: s.ticketHeaderLine2.trim(),
    ticketHeaderLine3: s.ticketHeaderLine3.trim(),
    publicQueueUrl: s.publicQueueUrl.trim(),
  };
}

export function LoginBrandingSettingsEditor({ initialSettings }: Props) {
  const router = useRouter();

  const [settings, setSettings] = useState<LoginSettings>(initialSettings);
  const [activeSection, setActiveSection] = useState<
    "general" | "login" | "register" | "users-ticket" | "queue-display"
  >("general");
  const [activePreview, setActivePreview] = useState<"login" | "ticket">("login");
  const [status, setStatus] = useState<
    "saved" | "dirty" | "saving" | "error"
  >("saved");
  const [error, setError] = useState<string | null>(null);

  function isPreviewTab(value: string): value is "login" | "ticket" {
    return value === "login" || value === "ticket";
  }

  const normalizedInitial = useMemo(
    () => JSON.stringify(normalizeSettings(initialSettings)),
    [initialSettings]
  );

  const isDirty = useMemo(() => {
    return JSON.stringify(normalizeSettings(settings)) !== normalizedInitial;
  }, [settings, normalizedInitial]);

  useEffect(() => {
    if (status === "saving") return;
    setStatus(isDirty ? "dirty" : "saved");
  }, [isDirty, status]);

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!isDirty) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  async function handleSave() {
    setError(null);
    setStatus("saving");
    try {
      const res = await fetch("/api/settings/login", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || "Failed to save settings");
      }

      const saved = (await res.json()) as LoginSettings;
      setSettings(saved);
      setStatus("saved");
      router.refresh();
    } catch (e: unknown) {
      setStatus("error");
      const message = e instanceof Error ? e.message : "Failed to save settings";
      setError(message);
    }
  }

  function handleReset() {
    setSettings(initialSettings);
    setError(null);
    setStatus("saved");
  }

  function setField<K extends keyof LoginSettings>(key: K, value: LoginSettings[K]) {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-6 shadow-sm dark:border-slate-800 dark:from-slate-950 dark:to-slate-950">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
              Login Settings
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Customize the logo and the text shown on your Login and Ticket screens.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
              {status === "saved" && "Saved"}
              {status === "dirty" && "Unsaved changes"}
              {status === "saving" && "Saving…"}
              {status === "error" && "Save failed"}
            </div>
            <Button
              variant="outline"
              onClick={handleReset}
              disabled={!isDirty || status === "saving"}
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={!isDirty || status === "saving"}>
              <Save className="mr-2 h-4 w-4" />
              Save/Publish
            </Button>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-200">
            {error}
          </div>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(520px,680px),minmax(420px,1fr)]">
        <div className="space-y-6">
          <Tabs value={activeSection} onValueChange={(v) => setActiveSection(v as any)}>
            <TabsList className="grid w-full grid-cols-2 sm:grid-cols-5">
              <TabsTrigger value="general">General</TabsTrigger>
              <TabsTrigger value="login">Login page</TabsTrigger>
              <TabsTrigger value="register">Register page</TabsTrigger>
              <TabsTrigger value="users-ticket">Users-ticket</TabsTrigger>
              <TabsTrigger value="queue-display">Queue display</TabsTrigger>
            </TabsList>

            <TabsContent value="general" className="mt-6 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>App Branding</CardTitle>
                  <CardDescription>Shared across login, kiosk, display, and tickets.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="title">App title</Label>
                    <Input
                      id="title"
                      value={settings.title}
                      onChange={(e) => setField("title", e.target.value)}
                      disabled={status === "saving"}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Logo</Label>
                    <ImageUpload
                      value={settings.logoUrl || ""}
                      onChange={(url) => setField("logoUrl", url.trim() ? url : null)}
                      placeholder="Paste a logo URL or upload"
                      disabled={status === "saving"}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Banner</Label>
                    <ImageUpload
                      value={settings.kioskBannerUrl || ""}
                      onChange={(url) => setField("kioskBannerUrl", url.trim() ? url : null)}
                      placeholder="Paste a banner URL or upload"
                      disabled={status === "saving"}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Favicon</Label>
                    <ImageUpload
                      value={settings.faviconUrl || ""}
                      onChange={(url) => setField("faviconUrl", url.trim() ? url : null)}
                      placeholder="Paste a favicon URL or upload"
                      disabled={status === "saving"}
                    />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="login" className="mt-6 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>App Messaging</CardTitle>
                  <CardDescription>Text shown on the login/register marketing panel.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="welcomeTitle">Welcome title</Label>
                    <Input
                      id="welcomeTitle"
                      value={settings.welcomeTitle}
                      onChange={(e) => setField("welcomeTitle", e.target.value)}
                      disabled={status === "saving"}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="bannerText">Banner text</Label>
                    <Input
                      id="bannerText"
                      value={settings.bannerText}
                      onChange={(e) => setField("bannerText", e.target.value)}
                      disabled={status === "saving"}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={settings.description}
                      onChange={(e) => setField("description", e.target.value)}
                      disabled={status === "saving"}
                      rows={3}
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Background</CardTitle>
                  <CardDescription>Used as the full-page background image.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <ImageUpload
                    value={settings.backgroundUrl}
                    onChange={(url) => setField("backgroundUrl", url.trim())}
                    placeholder="Paste a background URL or upload"
                    disabled={status === "saving"}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Login Text</CardTitle>
                  <CardDescription>Controls the login screen copy.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="loginHeading">Login headline</Label>
                    <Input
                      id="loginHeading"
                      value={settings.loginHeading}
                      onChange={(e) => setField("loginHeading", e.target.value)}
                      disabled={status === "saving"}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="loginSubtext">Login subheadline</Label>
                    <Textarea
                      id="loginSubtext"
                      value={settings.loginSubtext}
                      onChange={(e) => setField("loginSubtext", e.target.value)}
                      disabled={status === "saving"}
                      rows={3}
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Feature Cards</CardTitle>
                  <CardDescription>Shown on the left-side marketing panel.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="feature1Title">Feature 1 title</Label>
                      <Input
                        id="feature1Title"
                        value={settings.feature1Title}
                        onChange={(e) => setField("feature1Title", e.target.value)}
                        disabled={status === "saving"}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="feature1Icon">Feature 1 icon</Label>
                      <Input
                        id="feature1Icon"
                        value={settings.feature1Icon}
                        onChange={(e) => setField("feature1Icon", e.target.value)}
                        disabled={status === "saving"}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="feature1Desc">Feature 1 description</Label>
                    <Textarea
                      id="feature1Desc"
                      value={settings.feature1Desc}
                      onChange={(e) => setField("feature1Desc", e.target.value)}
                      disabled={status === "saving"}
                      rows={2}
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="feature2Title">Feature 2 title</Label>
                      <Input
                        id="feature2Title"
                        value={settings.feature2Title}
                        onChange={(e) => setField("feature2Title", e.target.value)}
                        disabled={status === "saving"}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="feature2Icon">Feature 2 icon</Label>
                      <Input
                        id="feature2Icon"
                        value={settings.feature2Icon}
                        onChange={(e) => setField("feature2Icon", e.target.value)}
                        disabled={status === "saving"}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="feature2Desc">Feature 2 description</Label>
                    <Textarea
                      id="feature2Desc"
                      value={settings.feature2Desc}
                      onChange={(e) => setField("feature2Desc", e.target.value)}
                      disabled={status === "saving"}
                      rows={2}
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="feature3Title">Feature 3 title</Label>
                      <Input
                        id="feature3Title"
                        value={settings.feature3Title}
                        onChange={(e) => setField("feature3Title", e.target.value)}
                        disabled={status === "saving"}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="feature3Icon">Feature 3 icon</Label>
                      <Input
                        id="feature3Icon"
                        value={settings.feature3Icon}
                        onChange={(e) => setField("feature3Icon", e.target.value)}
                        disabled={status === "saving"}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="feature3Desc">Feature 3 description</Label>
                    <Textarea
                      id="feature3Desc"
                      value={settings.feature3Desc}
                      onChange={(e) => setField("feature3Desc", e.target.value)}
                      disabled={status === "saving"}
                      rows={2}
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Colors</CardTitle>
                  <CardDescription>Used for buttons and accents.</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="primaryColor">Primary color</Label>
                    <Input
                      id="primaryColor"
                      value={settings.primaryColor}
                      onChange={(e) => setField("primaryColor", e.target.value)}
                      disabled={status === "saving"}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="accentColor">Accent color</Label>
                    <Input
                      id="accentColor"
                      value={settings.accentColor}
                      onChange={(e) => setField("accentColor", e.target.value)}
                      disabled={status === "saving"}
                    />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="register" className="mt-6 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Register Text</CardTitle>
                  <CardDescription>Controls the register screen copy.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="registerHeading">Register headline</Label>
                    <Input
                      id="registerHeading"
                      value={settings.registerHeading}
                      onChange={(e) => setField("registerHeading", e.target.value)}
                      disabled={status === "saving"}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="registerSubtext">Register subheadline</Label>
                    <Textarea
                      id="registerSubtext"
                      value={settings.registerSubtext}
                      onChange={(e) => setField("registerSubtext", e.target.value)}
                      disabled={status === "saving"}
                      rows={3}
                    />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="users-ticket" className="mt-6 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Kiosk Step 1</CardTitle>
                  <CardDescription>Header and welcome text on the kiosk flow.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="kioskTitle">Step 1 title</Label>
                    <Input
                      id="kioskTitle"
                      value={settings.kioskTitle}
                      onChange={(e) => setField("kioskTitle", e.target.value)}
                      disabled={status === "saving"}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="kioskWelcomeText">Welcome text</Label>
                    <Textarea
                      id="kioskWelcomeText"
                      value={settings.kioskWelcomeText}
                      onChange={(e) => setField("kioskWelcomeText", e.target.value)}
                      disabled={status === "saving"}
                      rows={2}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="kioskWelcomeSubtext">Subtext</Label>
                    <Textarea
                      id="kioskWelcomeSubtext"
                      value={settings.kioskWelcomeSubtext}
                      onChange={(e) => setField("kioskWelcomeSubtext", e.target.value)}
                      disabled={status === "saving"}
                      rows={2}
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Printable Ticket</CardTitle>
                  <CardDescription>Header lines and the public queue tracking URL.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="ticketHeaderLine1">Header line 1</Label>
                      <Input
                        id="ticketHeaderLine1"
                        value={settings.ticketHeaderLine1}
                        onChange={(e) => setField("ticketHeaderLine1", e.target.value)}
                        disabled={status === "saving"}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="ticketHeaderLine2">Header line 2</Label>
                      <Input
                        id="ticketHeaderLine2"
                        value={settings.ticketHeaderLine2}
                        onChange={(e) => setField("ticketHeaderLine2", e.target.value)}
                        disabled={status === "saving"}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="publicQueueUrl">Public queue URL</Label>
                    <Input
                      id="publicQueueUrl"
                      value={settings.publicQueueUrl}
                      onChange={(e) => setField("publicQueueUrl", e.target.value)}
                      disabled={status === "saving"}
                    />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="queue-display" className="mt-6 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Display Header</CardTitle>
                  <CardDescription>Shown on the live queue display page.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="ticketHeaderLine1-display">Header line 1</Label>
                      <Input
                        id="ticketHeaderLine1-display"
                        value={settings.ticketHeaderLine1}
                        onChange={(e) => setField("ticketHeaderLine1", e.target.value)}
                        disabled={status === "saving"}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="ticketHeaderLine2-display">Header line 2</Label>
                      <Input
                        id="ticketHeaderLine2-display"
                        value={settings.ticketHeaderLine2}
                        onChange={(e) => setField("ticketHeaderLine2", e.target.value)}
                        disabled={status === "saving"}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Display Footer</CardTitle>
                  <CardDescription>Shown at the bottom of the live queue display.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="footerText">Footer text</Label>
                    <Input
                      id="footerText"
                      value={settings.footerText}
                      onChange={(e) => setField("footerText", e.target.value)}
                      disabled={status === "saving"}
                    />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
              <Eye className="h-4 w-4" />
              Live Preview
            </div>
          </div>

          <Tabs
            value={activePreview}
            onValueChange={(v) => {
              if (isPreviewTab(v)) setActivePreview(v);
            }}
            className="w-full"
          >
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">Login preview</TabsTrigger>
              <TabsTrigger value="ticket">Ticket preview</TabsTrigger>
            </TabsList>
            <TabsContent value="login" className="mt-4">
              <LoginPreviewCard settings={settings} />
            </TabsContent>
            <TabsContent value="ticket" className="mt-4">
              <TicketPreviewCard settings={settings} />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
