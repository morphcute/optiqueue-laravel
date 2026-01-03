// src/app/auth/redirect/page.tsx
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AuthRedirectPage() {
  // 1. Get current session; this is per-request and per-cookie
  const session = await auth();

  if (!session?.user?.email) {
    redirect("/");
  }

  const email = session.user.email;

  // 2. Find the corresponding user row in legacy users table
  const dbUser = await prisma.user.findFirst({
    where: {
      Email: email,
      status: "Active",
    },
  });

  // If there is no row at all, treat as Student by default
  const role = dbUser?.Role ?? "Student";
  const normalizedRole = role.toUpperCase();

  // 3. Route based only on THIS role
  if (
    normalizedRole === "ADMINISTRATOR" ||
    normalizedRole === "STAFF" ||
    normalizedRole === "ADMIN"
  ) {
    redirect("/dashboard");
  }

  redirect("/student/dashboard");
}
