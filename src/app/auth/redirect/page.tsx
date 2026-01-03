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

  const user = await prisma.user.findFirst({
    where: { Email: email, status: "Active" },
  });

  const role = user?.Role ?? "Student";

  // Case-insensitive check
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
