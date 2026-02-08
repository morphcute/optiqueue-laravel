
// ===========================================
// FILE 1: src/app/register/page.tsx
// ===========================================
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import RegisterClient from "./page.client";

export const metadata: Metadata = {
  title: "Student Registration | OptiQueue",
};

export const dynamic = "force-dynamic";

const defaultSettings = {
  logoUrl: "",
  title: "OptiQueue",
  welcomeTitle: "Welcome to OptiQueue",
  description: "Sign in to manage queues, counters, and analytics.",
  backgroundUrl:
    "https://images.pexels.com/photos/1181400/pexels-photo-1181400.jpeg",
  bannerText: "Smart, real-time queuing for modern schools.",
  registerHeading: "Student Registration",
  registerSubtext: "Join OptiQueue and say goodbye to long waiting lines at school service counters",
  feature1Title: "Real-Time Tracking",
  feature1Desc:
    "Monitor queue positions and wait times instantly across all service counters",
  feature1Icon: "clock",
  feature2Title: "Multi-Counter Management",
  feature2Desc:
    "Coordinate registrar, cashier, accounting, and other service counters efficiently",
  feature2Icon: "clipboard",
  feature3Title: "Data & Analytics",
  feature3Desc:
    "Track peak hours, average wait times, and service efficiency metrics",
  feature3Icon: "chart",
  footerText: "© 2026 OptiQueue. All rights reserved.",
  primaryColor: "#3b82f6",
  accentColor: "#10b981",
};

export type RegisterSettings = typeof defaultSettings;

async function fetchSettings(): Promise<RegisterSettings> {
  const dbSettings = await prisma.loginSettings.findUnique({ where: { id: 1 } });
  if (!dbSettings) return defaultSettings;

  const dbAny = dbSettings as any;
  const welcomeTitle =
    typeof dbAny.welcomeTitle === "string" && dbAny.welcomeTitle.trim()
      ? dbAny.welcomeTitle
      : `Welcome to ${dbAny.title}`;

  return {
    logoUrl: dbSettings.logoUrl ?? "",
    title: dbSettings.title,
    welcomeTitle,
    description: dbSettings.description,
    backgroundUrl: dbSettings.backgroundUrl,
    bannerText: dbSettings.bannerText,
    registerHeading: dbSettings.registerHeading,
    registerSubtext: dbSettings.registerSubtext,
    feature1Title: dbSettings.feature1Title,
    feature1Desc: dbSettings.feature1Desc,
    feature1Icon: dbSettings.feature1Icon,
    feature2Title: dbSettings.feature2Title,
    feature2Desc: dbSettings.feature2Desc,
    feature2Icon: dbSettings.feature2Icon,
    feature3Title: dbSettings.feature3Title,
    feature3Desc: dbSettings.feature3Desc,
    feature3Icon: dbSettings.feature3Icon,
    footerText: dbSettings.footerText,
    primaryColor: dbSettings.primaryColor,
    accentColor: dbSettings.accentColor,
  };
}

export default async function RegisterPage() {
  const session = await auth();

  // If already logged in, redirect to dashboard
  if (session?.user) {
    redirect("/auth/redirect");
  }

  const settings = await fetchSettings();
  return <RegisterClient settings={settings} />;
}
