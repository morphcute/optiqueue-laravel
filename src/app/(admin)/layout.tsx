// src/app/(admin)/layout.tsx
import { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentQueueUser } from "@/lib/auth";
import AdminLayoutClient from "./layout.client";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const currentUser = await getCurrentQueueUser(); // User | null

  // No NextAuth-backed user mapped to a queue User → send to login
  if (!currentUser) {
    redirect("/");
  }

  const role = currentUser.Role;

  // Explicitly kick students out of admin area
  if (role === "Student" || role.toLowerCase() === "student") {
    redirect("/student/dashboard");
  }

  // Only allow admin/staff roles to stay in (admin)
  if (
    role !== "Administrator" &&
    role !== "Staff" &&
    role !== "Admin"
  ) {
    redirect("/");
  }

  return (
    <AdminLayoutClient currentUser={currentUser}>
      {children}
    </AdminLayoutClient>
  );
}
