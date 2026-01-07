// src/app/display/users-ticket/page.tsx
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import GenerateTicketClient from "./GenerateTicketClient";

export default async function GenerateTicketPage() {
  console.log("🟢 DISPLAY/USERS-TICKET PAGE EXECUTING");
  
  const session = await auth();
  
  console.log("🟢 Session:", {
    hasSession: !!session,
    email: session?.user?.email,
    role: (session?.user as any)?.role,
  });

  if (!session?.user) {
    console.log("🔴 NO SESSION - redirecting to login");
    const callbackUrl = "/display/users-ticket";
    redirect(`/?callbackUrl=${encodeURIComponent(callbackUrl)}`);
  }

  const rawRole = (session.user as any).role as string | undefined;
  const normalizedRole = rawRole?.toUpperCase() ?? "";

  console.log("🟢 Role check:", { rawRole, normalizedRole });

  const allowedRoles = ["ADMINISTRATOR", "STAFF", "ADMIN"];

  if (!normalizedRole || !allowedRoles.includes(normalizedRole)) {
    console.log("🔴 UNAUTHORIZED ROLE - redirecting to /unauthorized");
    redirect("/unauthorized");
  }

  console.log("✅ ACCESS GRANTED - rendering GenerateTicketClient");
  return <GenerateTicketClient />;
}
