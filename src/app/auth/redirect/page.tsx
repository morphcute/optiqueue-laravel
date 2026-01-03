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

  // Read *legacy* users table for authoritative role
  const dbUser = await prisma.user.findFirst({
    where: {
      Email: email,
      status: "Active",
    },
  });

  const role = dbUser?.Role ?? "Student";
  const normalizedRole = role.toUpperCase();

  if (
    normalizedRole === "ADMINISTRATOR" ||
    normalizedRole === "STAFF" ||
    normalizedRole === "ADMIN"
  ) {
    redirect("/dashboard");
  }

  redirect("/student/dashboard");
}
