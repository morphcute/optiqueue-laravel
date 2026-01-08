// src/app/auth/redirect/page.tsx
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AuthRedirectPage(
  props: { searchParams: Promise<{ callbackUrl?: string }> }
) {
  console.log("🔵 AUTH/REDIRECT PAGE EXECUTING");

  const session = await auth();
  const searchParams = await props.searchParams;
  const callbackUrl = searchParams.callbackUrl;

  if (!session?.user?.email) {
    console.log("🔴 No session in auth/redirect - going to /");
    redirect("/");
  }

  const email = session.user.email;

  const dbUser = await prisma.user.findFirst({
    where: { Email: email, status: "Active" },
  });

  const role = dbUser?.Role ?? "Student";
  const normalizedRole = role.toUpperCase();

  console.log("🔵 Auth redirect role check:", {
    role,
    normalizedRole,
    callbackUrl,
  });

  const isStaff =
    normalizedRole === "ADMINISTRATOR" ||
    normalizedRole === "STAFF" ||
    normalizedRole === "ADMIN";

  // Use callbackUrl only when coming from login (i.e. original request had it)
  // and avoid loops by redirecting there ONCE from auth/redirect
  if (isStaff && callbackUrl) {
    console.log("🔵 Staff/Admin with callbackUrl, redirecting to:", callbackUrl);
    redirect(callbackUrl);
  }

  if (isStaff) {
    console.log("🔵 Redirecting staff/admin to /dashboard");
    redirect("/dashboard");
  }

  console.log("🔵 Redirecting student to /student/dashboard");
  redirect("/student/dashboard");
}
