// src/lib/auth.ts
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

export async function getCurrentUser() {
  const store = await cookies(); // Add await here
  const token = store.get("session_token")?.value;
  if (!token) return null;

  const session = await prisma.session.findFirst({
    where: { session_token: token },
    include: { user: true },
  });

  if (!session || session.expires_at < new Date()) {
    return null;
  }

  return session.user;
}