// src/app/page.tsx
import { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import HomeClient from "./page.client";

export const metadata: Metadata = {
  title: "Login | OptiQueue",
};

export const dynamic = "force-dynamic";

const defaultSettings = {
  title: "Welcome to OptiQueue",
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
  const dbSettings = await prisma.loginSettings.findUnique({
    where: { id: 1 },
  });

  if (!dbSettings) return defaultSettings;

  return {
    title: dbSettings.title,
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
}

export default async function Home({
  searchParams,
}: {
  searchParams: { callbackUrl?: string };
}) {
  // Check if user is already logged in
  const session = await auth();
  
  if (session?.user) {
    const role = (session.user as any).role as string;
    const callbackUrl = searchParams.callbackUrl;
    
    console.log("✅ User already logged in:", session.user.email, "Role:", role);
    console.log("📍 CallbackUrl:", callbackUrl);
    
    // IMPORTANT: Check callbackUrl FIRST before any other redirects
    if (callbackUrl) {
      const protectedStaffRoutes = ["/display/users-ticket"];
      const isStaffRoute = protectedStaffRoutes.some(route => callbackUrl.startsWith(route));
      
      if (isStaffRoute) {
        // This is a staff-only route - check authorization
        const allowedRoles = ["Administrator", "Staff", "ADMINISTRATOR", "STAFF", "Admin", "ADMIN"];
        
        if (allowedRoles.includes(role)) {
          // Authorized - redirect to the callback URL
          console.log("✅ Authorized for staff route, redirecting to:", callbackUrl);
          redirect(callbackUrl);
        } else {
          // NOT authorized - Student trying to access staff page
          console.log("❌ Student attempting to access staff route, redirecting to unauthorized");
          redirect("/unauthorized");
        }
      } else {
        // Non-staff route - just redirect to callback
        console.log("✅ Redirecting to non-staff callback:", callbackUrl);
        redirect(callbackUrl);
      }
    }
    
    // No callbackUrl - redirect based on role to default pages
    if (role === "Administrator" || role === "Staff" || role === "ADMINISTRATOR" || role === "STAFF") {
      console.log("✅ Admin/Staff - redirecting to /display/users-ticket");
      redirect("/display/users-ticket");
    } else {
      // Redirect students to their default page
      console.log("✅ Student - redirecting to /auth/redirect");
      redirect("/auth/redirect");
    }
  }

  // If not logged in, show login page
  const settings = await fetchSettings();
  return <HomeClient settings={settings} />;
}
