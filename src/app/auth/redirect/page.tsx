// src/app/auth/redirect/page.tsx
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AuthRedirectPage() {
  const session = await auth();

  if (!session?.user?.email) {
    redirect("/");
  }

  const email = session.user.email;

  // Always read from the legacy users table
  const user = await prisma.user.findFirst({
    where: {
      Email: email,
      status: "Active",
    },
  });

  // If user row is missing, treat as Student by default
  const role = user?.Role ?? "Student";

  const normalizedRole = role.toUpperCase();

  // Admin or staff roles → /dashboard
  if (
    normalizedRole === "ADMINISTRATOR" ||
    normalizedRole === "STAFF" ||
    normalizedRole === "ADMIN"
  ) {
    redirect("/dashboard");
  }

  // Everyone else → /student/dashboard
  redirect("/student/dashboard");
}
