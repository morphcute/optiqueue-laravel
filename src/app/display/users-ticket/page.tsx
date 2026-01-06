// src/app/display/users-ticket/page.tsx
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import GenerateTicketClient from "./GenerateTicketClient";

export default async function GenerateTicketPage() {
  // Server-side auth check
  const session = await auth();
  
  console.log("🔍 Page - Session check:", {
    hasSession: !!session,
    role: session?.user?.role,
  });

  if (!session?.user) {
    console.log("❌ Page - No session, redirecting to login");
    redirect("/?callbackUrl=/display/users-ticket");
  }

  // Check role
  const allowedRoles = ["Administrator", "Staff", "ADMINISTRATOR", "STAFF", "Admin", "ADMIN"];
  const userRole = (session.user as any).role as string;

  if (!userRole || !allowedRoles.includes(userRole)) {
    console.log("❌ Page - Unauthorized role:", userRole);
    redirect("/unauthorized");
  }

  console.log("✅ Page - Access granted to:", session.user.email);

  return <GenerateTicketClient />;
}
