// ============================================
// FILE 4: src/app/actions/login.ts (Already Good - No Changes Needed)
// ============================================
"use server";

import { signIn } from "@/auth";

export type LoginState = { error?: string };

export async function credentialsLoginAction(
  _prevState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const callbackUrl = (formData.get("callbackUrl") as string | null) || "/auth/redirect";

  if (!email || !password) {
    return { error: "Please enter both email and password." };
  }

  try {
    await signIn("credentials", {
      email,
      password,
      redirectTo: callbackUrl,
    });
  } catch (error: any) {
    if (error.type === "CredentialsSignin") {
      return { error: "Incorrect email or password." };
    }

    if (error?.message?.includes("NEXT_REDIRECT")) {
      throw error;
    }

    return { error: "An error occurred. Please try again." };
  }

  return { error: undefined };
}