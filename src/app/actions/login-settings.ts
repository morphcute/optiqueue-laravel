// src/app/actions/login-settings.ts
"use server";

import { prisma } from "@/lib/prisma";
import type { LoginSettings } from "@/types/login-settings";

export async function saveLoginSettings(settings: LoginSettings): Promise<LoginSettings> {
  try {
    const updated = await prisma.loginSettings.upsert({
      where: { id: 1 },
      update: {
        title: settings.title,
        description: settings.description,
        backgroundUrl: settings.backgroundUrl,
        bannerText: settings.bannerText,
      },
      create: {
        id: 1,
        title: settings.title,
        description: settings.description,
        backgroundUrl: settings.backgroundUrl,
        bannerText: settings.bannerText,
      },
    });

    return {
      title: updated.title,
      description: updated.description,
      backgroundUrl: updated.backgroundUrl,
      bannerText: updated.bannerText,
    };
  } catch (error) {
    console.error("Failed to save login settings:", error);
    throw error;
  }
}