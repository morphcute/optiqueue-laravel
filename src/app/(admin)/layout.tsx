// src/app/(admin)/layout.tsx
import { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentQueueUser } from "@/lib/auth";
import AdminLayoutClient from "./layout.client";
import { ActivationGuard } from "@/components/activation/ActivationGuard";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const currentUser = await getCurrentQueueUser();

  if (!currentUser) {
    redirect("/");
  }

  const normalizedRole = currentUser.Role.toUpperCase();

  // Kick students out of admin area
  if (normalizedRole === "STUDENT") {
    redirect("/student/dashboard");
  }

  // Only allow admin/staff
  if (
    normalizedRole !== "ADMINISTRATOR" &&
    normalizedRole !== "STAFF" &&
    normalizedRole !== "ADMIN"
  ) {
    redirect("/");
  }

  return (
    <ActivationGuard>
      <AdminLayoutClient currentUser={currentUser}>{children}</AdminLayoutClient>
    </ActivationGuard>
  );
} 
