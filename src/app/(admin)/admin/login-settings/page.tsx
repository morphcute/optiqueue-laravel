import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentQueueUser } from "@/lib/auth";
import { LoginBrandingSettingsEditor } from "@/components/settings/login-branding-settings-editor";
import type { LoginSettings } from "@/types/login-settings";

export const dynamic = "force-dynamic";

function normalizeRole(role: string): string {
  return role.trim().toUpperCase();
}

export default async function AdminLoginSettingsPage() {
  const currentUser = await getCurrentQueueUser();

  if (!currentUser) {
    redirect("/");
  }

  const role = normalizeRole(currentUser.Role || "");
  if (role !== "ADMIN" && role !== "ADMINISTRATOR") {
    redirect("/dashboard");
  }

  let dbSettings: any;
  try {
    dbSettings = await prisma.loginSettings.upsert({
      where: { id: 1 },
      update: {},
      create: { id: 1 },
    });
  } catch (e: any) {
    if (e?.code === "P2022") {
      return (
        <div className="mx-auto w-full max-w-6xl px-4 py-6">
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-900 dark:border-red-900/40 dark:bg-red-950/40 dark:text-red-100">
            <div className="text-base font-semibold">Database schema needs update</div>
            <div className="mt-2 leading-relaxed">
              The current database is missing required columns for Login Settings.
              Run <span className="font-mono">pnpm prisma migrate deploy</span> against the same database URL.
            </div>
          </div>
        </div>
      );
    }
    throw e;
  }

  const welcomeTitle =
    typeof dbSettings.welcomeTitle === "string" && dbSettings.welcomeTitle.trim()
      ? dbSettings.welcomeTitle
      : `Welcome to ${dbSettings.title}`;

  const initialSettings: LoginSettings = {
    logoUrl: dbSettings.logoUrl ?? null,
    kioskBannerUrl: dbSettings.kioskBannerUrl ?? null,
    faviconUrl: dbSettings.faviconUrl ?? null,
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
    registerHeading: dbSettings.registerHeading,
    registerSubtext: dbSettings.registerSubtext,
    footerText: dbSettings.footerText,
    primaryColor: dbSettings.primaryColor,
    accentColor: dbSettings.accentColor,
    kioskTitle: dbSettings.kioskTitle,
    kioskWelcomeText: dbSettings.kioskWelcomeText,
    kioskWelcomeSubtext: dbSettings.kioskWelcomeSubtext,
    ticketHeaderLine1: dbSettings.ticketHeaderLine1,
    ticketHeaderLine2: dbSettings.ticketHeaderLine2,
    ticketHeaderLine3: dbSettings.ticketHeaderLine3,
    publicQueueUrl: dbSettings.publicQueueUrl,
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6">
      <LoginBrandingSettingsEditor initialSettings={initialSettings} />
    </div>
  );
}
