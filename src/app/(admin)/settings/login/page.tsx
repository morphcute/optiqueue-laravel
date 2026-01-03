// src/app/(admin)/settings/login/page.tsx
import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { LoginSettingsForm } from "@/components/settings/login-settings-form";

export default async function LoginSettingsPage() {
  const session = await getServerSession();

  if (!session?.user) {
    redirect("/login");
  }

  // Only admins can access this page (AuthUser.role)
  const role = (session.user.role || "").toLowerCase();

  if (role !== "administrator" && role !== "admin") {
    redirect("/dashboard");
  }

  // Fetch current settings
  const settings = await prisma.loginSettings.findUnique({
    where: { id: 1 },
  });

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Login Page Settings</h1>
        <p className="text-muted-foreground">
          Customize the appearance and content of your login page
        </p>
      </div>

      <LoginSettingsForm
        initialSettings={
          settings
            ? {
                title: settings.title,
                description: settings.description,
                backgroundUrl: settings.backgroundUrl,
                bannerText: settings.bannerText,
                loginHeading: settings.loginHeading,
                loginSubtext: settings.loginSubtext,
                feature1Title: settings.feature1Title,
                feature1Desc: settings.feature1Desc,
                feature1Icon: settings.feature1Icon,
                feature2Title: settings.feature2Title,
                feature2Desc: settings.feature2Desc,
                feature2Icon: settings.feature2Icon,
                feature3Title: settings.feature3Title,
                feature3Desc: settings.feature3Desc,
                feature3Icon: settings.feature3Icon,
                registerHeading: settings.registerHeading,
                registerSubtext: settings.registerSubtext,
                footerText: settings.footerText,
                primaryColor: settings.primaryColor,
                accentColor: settings.accentColor,
              }
            : undefined
        }
      />
    </div>
  );
}
