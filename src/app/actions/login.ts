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
  const callbackUrl =
    (formData.get("callbackUrl") as string | null) || "/auth/redirect";

  console.log("🔵 credentialsLoginAction called:", {
    email,
    callbackUrl,
  });

  if (!email || !password) {
    return { error: "Please enter both email and password." };
  }

  try {
    console.log("🔵 Calling signIn with credentials...");

    await signIn("credentials", {
      email,
      password,
      redirectTo: callbackUrl,
    });
  } catch (error: any) {
    console.error("❌ signIn error:", error);

    if (error.type === "CredentialsSignin") {
      return { error: "Incorrect email or password." };
    }

    if (error?.message?.includes("NEXT_REDIRECT")) {
      console.log("✅ Redirecting after successful login");
      throw error;
    }

    throw error;
  }

  return { error: undefined };
}
