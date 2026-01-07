// src/app/auth/redirect/page.tsx
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AuthRedirectPage() {
  console.log("🔵 AUTH/REDIRECT PAGE EXECUTING");
  
  const session = await auth();

  if (!session?.user?.email) {
    console.log("🔴 No session in auth/redirect - going to /");
    redirect("/");
  }

  const email = session.user.email;

  const dbUser = await prisma.user.findFirst({
    where: {
      Email: email,
      status: "Active",
    },
  });

  const role = dbUser?.Role ?? "Student";
  const normalizedRole = role.toUpperCase();

  console.log("🔵 Auth redirect role check:", { role, normalizedRole });

  if (
    normalizedRole === "ADMINISTRATOR" ||
    normalizedRole === "STAFF" ||
    normalizedRole === "ADMIN"
  ) {
    console.log("🔵 Redirecting to /dashboard");
    redirect("/dashboard");
  }

  console.log("🔵 Redirecting to /student/dashboard");
  redirect("/student/dashboard");
}
