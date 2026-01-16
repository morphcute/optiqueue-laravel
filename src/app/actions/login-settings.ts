// ===========================================
// FILE: src/app/actions/login-settings.ts
// ===========================================
"use server";

import { prisma } from "@/lib/prisma";
import type { LoginSettings } from "@/types/login-settings";
import { revalidatePath } from "next/cache";

export async function saveLoginSettings(settings: LoginSettings): Promise<LoginSettings> {
  try {
    const updated = await prisma.loginSettings.upsert({
      where: { id: 1 },
      update: settings,
      create: {
        id: 1,
        ...settings,
      },
    });

    // Revalidate all pages that use these settings
    revalidatePath("/");
    revalidatePath("/register");
    revalidatePath("/settings/login");

    return {
      title: updated.title,
      description: updated.description,
      backgroundUrl: updated.backgroundUrl,
      bannerText: updated.bannerText,
      loginHeading: updated.loginHeading,
      loginSubtext: updated.loginSubtext,
      feature1Title: updated.feature1Title,
      feature1Desc: updated.feature1Desc,
      feature1Icon: updated.feature1Icon,
      feature2Title: updated.feature2Title,
      feature2Desc: updated.feature2Desc,
      feature2Icon: updated.feature2Icon,
      feature3Title: updated.feature3Title,
      feature3Desc: updated.feature3Desc,
      feature3Icon: updated.feature3Icon,
      registerHeading: updated.registerHeading,
      registerSubtext: updated.registerSubtext,
      footerText: updated.footerText,
      primaryColor: updated.primaryColor,
      accentColor: updated.accentColor,
    };
  } catch (error) {
    console.error("Failed to save login settings:", error);
    throw error;
  }
}