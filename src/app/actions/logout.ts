// src/app/actions/logout.ts
"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { signOut } from "@/auth"; // <- import from NextAuth

export async function logoutAction(userId: number): Promise<void> {
  if (!userId || userId === 0) {
    throw new Error("User ID is required");
  }

  try {
    // 1) Mark legacy user as logged out
    await prisma.user.update({
      where: { UserID: userId },
      data: { LoggedIn: "No" },
    });

    // 2) Delete legacy sessions for this user
    await prisma.session.deleteMany({
      where: { user_id: userId },
    });

    // 3) Clear custom cookie
    const cookieStore = await cookies();
    cookieStore.delete("session_token");

    // 4) Sign out of NextAuth (clears its session/JWT cookies)
    await signOut({ redirectTo: "/" });
  } catch (error) {
    console.error("Logout error:", error);
    throw error;
  }

  // Fallback redirect (in case signOut didn't)
  redirect("/");
}
