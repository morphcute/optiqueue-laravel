// src/app/page.tsx
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import HomeClient from "./page.client";

export async function generateMetadata(): Promise<Metadata> {
  const dbSettings = await prisma.loginSettings
    .findUnique({ where: { id: 1 } })
    .catch(() => null);

  const title = dbSettings?.title?.trim() || "OptiQueue";
  return {
    title: `Login | ${title}`,
  };
}

export const dynamic = "force-dynamic";

const defaultSettings = {
  logoUrl: "",
  title: "OptiQueue",
  welcomeTitle: "Welcome to OptiQueue",
  description: "Sign in to manage queues, counters, and analytics.",
  backgroundUrl:
    "https://images.pexels.com/photos/1181400/pexels-photo-1181400.jpeg",
  bannerText: "Smart, real-time queuing for modern schools.",
  loginHeading: "Sign In",
  loginSubtext:
    "Access your OptiQueue account to manage queues and services",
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

export type LoginSettings = typeof defaultSettings;

async function fetchSettings(): Promise<LoginSettings> {
  try {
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
      loginHeading: dbSettings.loginHeading,
      loginSubtext: dbSettings.loginSubtext,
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
  } catch (e: any) {
    if (e?.code === "P2022") {
      return defaultSettings;
    }
    throw e;
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default async function Home(props: any) {
  const session = await auth();
  
  // Await searchParams in Next.js 15
  const searchParams = await props.searchParams;
  const callbackUrl = searchParams?.callbackUrl as string | undefined;
  const error = searchParams?.error as string | undefined;

  const hasBlockingError = !!error;

  // If logged in and we have a callbackUrl (e.g. /display/users-ticket),
  // go directly there.
  if (session?.user && callbackUrl && !hasBlockingError) {
    const isSafePath =
      callbackUrl.startsWith("/") &&
      !callbackUrl.startsWith("//") &&
      !callbackUrl.startsWith("/api/");

    if (isSafePath) {
      redirect(callbackUrl);
    }
  }

  // Logged in with no callbackUrl → normal central redirect
  if (session?.user && !hasBlockingError) {
    redirect("/auth/redirect");
  }

  const settings = await fetchSettings();
  return <HomeClient settings={settings} />;
}
