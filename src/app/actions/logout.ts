// src/app/actions/logout.ts
"use server";

import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { signOut } from "@/auth";

export async function logoutAction(userId: number): Promise<void> {
  if (!userId || userId === 0) {
    throw new Error("User ID is required");
  }

  try {
    // 1. Mark legacy user as logged out
    await prisma.user.update({
      where: { UserID: userId },
      data: { LoggedIn: "No" },
    });

    // 2. Delete legacy sessions for this user
    await prisma.session.deleteMany({
      where: { user_id: userId },
    });

    // 3. Clear custom session cookie
    const cookieStore = await cookies();
    cookieStore.delete("session_token");

    console.log("✅ User logged out:", userId);
  } catch (error) {
    console.error("❌ Logout error:", error);
    throw error;
  }

  // 4. Sign out of NextAuth (this handles the redirect automatically)
  // No need for redirect() after this - signOut() already does it
  await signOut({ redirectTo: "/" });
}
