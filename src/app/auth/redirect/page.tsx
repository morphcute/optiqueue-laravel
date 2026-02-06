// ============================================
// FILE 2: src/app/auth/redirect/page.tsx (Fixed - Catches All Errors)
// ============================================
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function AuthRedirectPage({ searchParams }: PageProps) {
  try {
    console.log("🔵 [REDIRECT] Page executing");

    // Get session and params
    const [session, params] = await Promise.all([
      auth(),
      searchParams
    ]);

    const callbackUrl = params?.callbackUrl as string | undefined;

    // Check session
    if (!session?.user?.email) {
      console.log("🔴 [REDIRECT] No session, redirecting to login");
      redirect("/?error=NoSession");
    }

    const email = session.user.email;

    // Fetch user with timeout protection
    const dbUser = await Promise.race([
      prisma.user.findFirst({
        where: { 
          Email: email, 
          status: "Active" 
        },
      }),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error("Database timeout")), 5000)
      )
    ]).catch((error) => {
      console.error("🔴 [REDIRECT] Database query failed:", error);
      return null;
    }) as any;

    if (!dbUser) {
      console.log("🔴 [REDIRECT] User not found:", email);
      redirect("/?error=UserNotFound");
    }

    // Role-based redirect
    const role = (dbUser.Role || "Student").toUpperCase();
    const isStaff = ["ADMINISTRATOR", "STAFF", "ADMIN"].includes(role);

    console.log("✅ [REDIRECT] User authenticated:", { email, role });

    if (isStaff) {
      // Avoid redirect loops
      if (
        callbackUrl && 
        callbackUrl.startsWith("/") && 
        callbackUrl !== "/auth/redirect" && 
        callbackUrl !== "/"
      ) {
        redirect(callbackUrl);
      }
      redirect("/dashboard");
    }

    redirect("/student/dashboard");

  } catch (error: any) {
    // Allow Next.js redirects to pass through
    if (error?.digest?.startsWith('NEXT_REDIRECT')) {
      throw error;
    }

    // Log and handle all other errors
    console.error("💥 [REDIRECT] Unexpected error:", {
      message: error?.message,
      name: error?.name,
      digest: error?.digest,
    });

    // Redirect to login with error
    redirect("/?error=RedirectError");
  }
}
