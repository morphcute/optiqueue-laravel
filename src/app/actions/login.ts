// src/app/actions/login.ts
"use server";

import { signIn } from "@/auth";

export type LoginState = { error?: string };

export async function credentialsLoginAction(
  _prevState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const identifier = formData.get("identifier") as string;
  const password = formData.get("password") as string;
  const loginType = formData.get("loginType") as string;
  const callbackUrl = (formData.get("callbackUrl") as string | null) || "/auth/redirect";

  if (!identifier || !password) {
    return { error: `Please enter both ${loginType} and password.` };
  }

  try {
    await signIn("credentials", {
      identifier,
      password,
      loginType,
      redirectTo: callbackUrl,
    });
  } catch (error: any) {
    if (error.type === "CredentialsSignin") {
      return { error: `Incorrect ${loginType} or password.` };
    }

    if (error?.message?.includes("NEXT_REDIRECT")) {
      throw error;
    }

    return { error: "An error occurred. Please try again." };
  }

  return { error: undefined };
}