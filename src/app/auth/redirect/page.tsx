import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function AuthRedirectPage({ searchParams }: PageProps) {
  console.log("🔵 AUTH/REDIRECT PAGE EXECUTING");

  // 1. Get Session and Params
  const [session, params] = await Promise.all([
    auth(),
    searchParams
  ]);

  const callbackUrl = params?.callbackUrl as string | undefined;

  // 2. Session Validation
  if (!session?.user?.email) {
    console.log("🔴 No session found, redirecting to login");
    redirect("/");
  }

  // 3. Database User Lookup
  const email = session.user.email;
  const dbUser = await prisma.user.findFirst({
    where: { 
      Email: email, 
      status: "Active" 
    },
  });

  // 4. Handle Case where user is authenticated but not in DB
  if (!dbUser) {
    console.log("🔴 User not found in DB or Inactive:", email);
    redirect("/?error=AccessDenied");
  }

  // 5. Role Normalization
  const role = (dbUser.Role || "Student").toUpperCase();
  const isStaff = ["ADMINISTRATOR", "STAFF", "ADMIN"].includes(role);

  console.log("🔵 Auth check complete:", { email, role, isStaff, callbackUrl });

  // 6. Final Redirect Logic
  if (isStaff) {
    // If we have a valid callbackUrl, go there. Otherwise, go to dashboard.
    if (callbackUrl && callbackUrl.startsWith("/")) {
      console.log("🔵 Redirecting Staff to callback:", callbackUrl);
      redirect(callbackUrl);
    }
    console.log("🔵 Redirecting Staff to /dashboard");
    redirect("/dashboard");
  }

  // 7. Student Redirect
  console.log("🔵 Redirecting Student to /student/dashboard");
  redirect("/student/dashboard");
}