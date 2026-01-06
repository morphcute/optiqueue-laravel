// ============================================
// FILE: src/app/display/users-ticket/page.tsx
// Server Component - Handles Authentication
// ============================================

import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import GenerateTicketClient from "./GenerateTicketClient";

export default async function GenerateTicketPage() {
  // Check authentication and require Administrator or Staff role
  try {
    await requireRole(["Administrator", "Staff"]);
  } catch (error) {
    // Redirect to login if not authenticated or unauthorized
    redirect("/");
  }

  // If authenticated and authorized, render the client component
  return <GenerateTicketClient />;
}



