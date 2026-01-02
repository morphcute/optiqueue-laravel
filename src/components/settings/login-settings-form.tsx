// src/components/settings/login-settings-form.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { saveLoginSettings } from "@/app/actions/login-settings";
import type { LoginSettings } from "@/types/login-settings";
import { ArrowLeft, Save, RotateCcw, Eye } from "lucide-react";

type Props = {
  initialSettings?: LoginSettings;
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
  registerHeading: "Student Registration",
  registerSubtext: "Join OptiQueue and say goodbye to long waiting lines at school service counters",
  footerText: "© 2026 OptiQueue. All rights reserved.",
  primaryColor: "#3b82f6",
  accentColor: "#10b981",
};

export function LoginSettingsForm({ initialSettings }: Props) {
  const router = useRouter();
  const [settings, setSettings] = useState<LoginSettings>(
    initialSettings ?? defaultSettings
  );
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  function handleChange<K extends keyof LoginSettings>(
    key: K,
    value: LoginSettings[K]
  ) {
    setSettings((prev) => ({ ...prev, [key]: value }));
    setSuccess(false);
  }

  async function handleSave() {
    setError(null);
    setSuccess(false);
    setIsPending(true);
    
    try {
      await saveLoginSettings(settings);
      setSuccess(true);
      router.refresh();
    } catch (error) {
      console.error("Failed to save settings:", error);
      setError("Failed to save settings. Please try again.");
    } finally {
      setIsPending(false);
    }
  }

  function handleReset() {
    setSettings(initialSettings ?? defaultSettings);
    setSuccess(false);
    setError(null);
  }

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          onClick={() => router.back()}
          disabled={isPending}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>

        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={handleReset}
            disabled={isPending}
          >
            <RotateCcw className="w-4 h-4 mr-2" />
            Reset
          </Button>
          <Button
            onClick={handleSave}
            disabled={isPending}
          >
            <Save className="w-4 h-4 mr-2" />
            {isPending ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </div>

      {/* Status Messages */}
      {error && (
        <div className="p-4 rounded-lg bg-destructive/10 text-destructive border border-destructive/20">
          {error}
        </div>
      )}

      {success && (
        <div className="p-4 rounded-lg bg-green-500/10 text-green-600 dark:text-green-400 border border-green-500/20">
          Settings saved successfully! Changes are now live.
        </div>
      )}

      {/* Tabbed Settings */}
      <Tabs defaultValue="general" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="login">Login Page</TabsTrigger>
          <TabsTrigger value="features">Features</TabsTrigger>
          <TabsTrigger value="register">Register Page</TabsTrigger>
        </TabsList>

        {/* General Tab */}
        <TabsContent value="general" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>General Settings</CardTitle>
              <CardDescription>
                Main branding and appearance settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Site Title</Label>
                <Input
                  id="title"
                  value={settings.title}
                  onChange={(e) => handleChange("title", e.target.value)}
                  disabled={isPending}
                  placeholder="Welcome to OptiQueue"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Site Description</Label>
                <Textarea
                  id="description"
                  value={settings.description}
                  onChange={(e) => handleChange("description", e.target.value)}
                  disabled={isPending}
                  placeholder="Sign in to manage queues, counters, and analytics."
                  rows={2}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="backgroundUrl">Background Image URL</Label>
                <Input
                  id="backgroundUrl"
                  value={settings.backgroundUrl}
                  onChange={(e) => handleChange("backgroundUrl", e.target.value)}
                  disabled={isPending}
                  placeholder="https://images.pexels.com/..."
                  type="url"
                />
                {settings.backgroundUrl && (
                  <div className="mt-2 rounded-lg overflow-hidden border border-border">
                    <img 
                      src={settings.backgroundUrl} 
                      alt="Background preview" 
                      className="w-full h-32 object-cover" 
                      onError={(e) => {
                        e.currentTarget.src = "";
                        e.currentTarget.className = "hidden";
                      }}
                    />
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="bannerText">Banner Text</Label>
                <Input
                  id="bannerText"
                  value={settings.bannerText}
                  onChange={(e) => handleChange("bannerText", e.target.value)}
                  disabled={isPending}
                  placeholder="Smart, real-time queuing for modern schools."
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="footerText">Footer Text</Label>
                <Input
                  id="footerText"
                  value={settings.footerText}
                  onChange={(e) => handleChange("footerText", e.target.value)}
                  disabled={isPending}
                  placeholder="© 2026 OptiQueue. All rights reserved."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="primaryColor">Primary Color</Label>
                  <div className="flex gap-2">
                    <Input
                      id="primaryColor"
                      type="color"
                      value={settings.primaryColor}
                      onChange={(e) => handleChange("primaryColor", e.target.value)}
                      disabled={isPending}
                      className="w-20 h-10"
                    />
                    <Input
                      value={settings.primaryColor}
                      onChange={(e) => handleChange("primaryColor", e.target.value)}
                      disabled={isPending}
                      placeholder="#3b82f6"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="accentColor">Accent Color</Label>
                  <div className="flex gap-2">
                    <Input
                      id="accentColor"
                      type="color"
                      value={settings.accentColor}
                      onChange={(e) => handleChange("accentColor", e.target.value)}
                      disabled={isPending}
                      className="w-20 h-10"
                    />
                    <Input
                      value={settings.accentColor}
                      onChange={(e) => handleChange("accentColor", e.target.value)}
                      disabled={isPending}
                      placeholder="#10b981"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Login Page Tab */}
        <TabsContent value="login" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Login Page Content</CardTitle>
              <CardDescription>
                Customize the login form card text
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="loginHeading">Login Card Heading</Label>
                <Input
                  id="loginHeading"
                  value={settings.loginHeading}
                  onChange={(e) => handleChange("loginHeading", e.target.value)}
                  disabled={isPending}
                  placeholder="Sign In"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="loginSubtext">Login Card Subtext</Label>
                <Textarea
                  id="loginSubtext"
                  value={settings.loginSubtext}
                  onChange={(e) => handleChange("loginSubtext", e.target.value)}
                  disabled={isPending}
                  placeholder="Access your OptiQueue account to manage queues and services"
                  rows={2}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Features Tab */}
        <TabsContent value="features" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Feature Cards</CardTitle>
              <CardDescription>
                Edit the three feature cards shown on the login page
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Feature 1 */}
              <div className="space-y-4 p-4 border rounded-lg">
                <h4 className="font-semibold">Feature 1</h4>
                <div className="space-y-2">
                  <Label htmlFor="feature1Title">Title</Label>
                  <Input
                    id="feature1Title"
                    value={settings.feature1Title}
                    onChange={(e) => handleChange("feature1Title", e.target.value)}
                    disabled={isPending}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="feature1Desc">Description</Label>
                  <Textarea
                    id="feature1Desc"
                    value={settings.feature1Desc}
                    onChange={(e) => handleChange("feature1Desc", e.target.value)}
                    disabled={isPending}
                    rows={2}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="feature1Icon">Icon (clock/clipboard/chart)</Label>
                  <Input
                    id="feature1Icon"
                    value={settings.feature1Icon}
                    onChange={(e) => handleChange("feature1Icon", e.target.value)}
                    disabled={isPending}
                  />
                </div>
              </div>

              {/* Feature 2 */}
              <div className="space-y-4 p-4 border rounded-lg">
                <h4 className="font-semibold">Feature 2</h4>
                <div className="space-y-2">
                  <Label htmlFor="feature2Title">Title</Label>
                  <Input
                    id="feature2Title"
                    value={settings.feature2Title}
                    onChange={(e) => handleChange("feature2Title", e.target.value)}
                    disabled={isPending}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="feature2Desc">Description</Label>
                  <Textarea
                    id="feature2Desc"
                    value={settings.feature2Desc}
                    onChange={(e) => handleChange("feature2Desc", e.target.value)}
                    disabled={isPending}
                    rows={2}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="feature2Icon">Icon (clock/clipboard/chart)</Label>
                  <Input
                    id="feature2Icon"
                    value={settings.feature2Icon}
                    onChange={(e) => handleChange("feature2Icon", e.target.value)}
                    disabled={isPending}
                  />
                </div>
              </div>

              {/* Feature 3 */}
              <div className="space-y-4 p-4 border rounded-lg">
                <h4 className="font-semibold">Feature 3</h4>
                <div className="space-y-2">
                  <Label htmlFor="feature3Title">Title</Label>
                  <Input
                    id="feature3Title"
                    value={settings.feature3Title}
                    onChange={(e) => handleChange("feature3Title", e.target.value)}
                    disabled={isPending}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="feature3Desc">Description</Label>
                  <Textarea
                    id="feature3Desc"
                    value={settings.feature3Desc}
                    onChange={(e) => handleChange("feature3Desc", e.target.value)}
                    disabled={isPending}
                    rows={2}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="feature3Icon">Icon (clock/clipboard/chart)</Label>
                  <Input
                    id="feature3Icon"
                    value={settings.feature3Icon}
                    onChange={(e) => handleChange("feature3Icon", e.target.value)}
                    disabled={isPending}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Register Page Tab */}
        <TabsContent value="register" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Register Page Content</CardTitle>
              <CardDescription>
                Customize the registration page text
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="registerHeading">Register Page Heading</Label>
                <Input
                  id="registerHeading"
                  value={settings.registerHeading}
                  onChange={(e) => handleChange("registerHeading", e.target.value)}
                  disabled={isPending}
                  placeholder="Student Registration"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="registerSubtext">Register Page Subtext</Label>
                <Textarea
                  id="registerSubtext"
                  value={settings.registerSubtext}
                  onChange={(e) => handleChange("registerSubtext", e.target.value)}
                  disabled={isPending}
                  placeholder="Join OptiQueue and say goodbye to long waiting lines..."
                  rows={2}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}