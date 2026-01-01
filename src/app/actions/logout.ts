// src/app/actions/logout.ts
"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

export async function logoutAction(userId: number): Promise<void> {
  if (!userId || userId === 0) {
    throw new Error("User ID is required");
  }

  try {
    // Update LoggedIn status to "No"
    await prisma.user.update({
      where: { UserID: userId },
      data: { LoggedIn: "No" },
    });

    // Delete session from database
    await prisma.session.deleteMany({
      where: { user_id: userId },
    });

    // Clear cookies
    const cookieStore = await cookies();
    cookieStore.delete("session_token");
  } catch (error) {
    console.error("Logout error:", error);
    throw error;
  }

  redirect("/");
}