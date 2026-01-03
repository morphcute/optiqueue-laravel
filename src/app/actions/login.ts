// src/app/actions/login.ts
"use server";

import { signIn } from "@/auth";

export type LoginState = { error?: string };

export async function credentialsLoginAction(
  _prevState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (!email || !password) {
    return { error: "Please enter both email and password." };
  }

  try {
    await signIn("credentials", {
      redirectTo: "/auth/redirect",
      email,
      password,
    });
  } catch (error: any) {
    if (error.type === "CredentialsSignin") {
      return { error: "Incorrect email or password." };
    }
    throw error;
  }

  return { error: undefined };
}
