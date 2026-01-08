// src/app/actions/google-signin.ts
"use server";

import { signIn } from "@/auth";

export async function googleSignInAction(formData: FormData) {
  const callbackUrl =
    (formData.get("callbackUrl") as string | null) || "/auth/redirect";

  await signIn("google", { redirectTo: callbackUrl });
}
