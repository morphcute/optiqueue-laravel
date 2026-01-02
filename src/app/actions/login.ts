// src/app/actions/login.ts
"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";

export type LoginState = { error?: string };

export async function credentialsLoginAction(
  _prevState: LoginState,
  formData: FormData
): Promise<LoginState> {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (!email || !password) {
    return { error: "Please enter both email and password." };
  }

  const user = await prisma.user.findFirst({
    where: { Email: email, status: "Active" },
  });

  if (!user) {
    return { error: "Incorrect email or password." };
  }

  const ok = await bcrypt.compare(password, user.Password);
  if (!ok) {
    return { error: "Incorrect email or password." };
  }

  const token = crypto.randomUUID();
  const expires = new Date();
  expires.setDate(expires.getDate() + 7);

  // Create session and update LoggedIn status to "Yes"
  await prisma.session.create({
    data: {
      user_id: user.UserID,
      session_token: token,
      expires_at: expires,
    },
  });

  await prisma.user.update({
    where: { UserID: user.UserID },
    data: { LoggedIn: "Yes" },
  });

  const cookieStore = await cookies();
  cookieStore.set("session_token", token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    expires,
  });

  const role = user.Role;

  // Role-based redirects
  if (role === "Administrator" || role === "Staff") {
    redirect("/dashboard");
  } else if (role === "Student") {
    redirect("/student/dashboard");
  } else {
    // Fallback for any other roles
    redirect("/");
  }

  return { error: undefined };
}