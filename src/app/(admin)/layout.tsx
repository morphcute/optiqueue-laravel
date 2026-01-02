// src/app/(admin)/layout.tsx
import { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import AdminLayoutClient from "../(admin)/layout.client";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const currentUser = await getCurrentUser();
  
  // Redirect if no user
  if (!currentUser) {
    redirect("/");
  }

  // Redirect students to their dashboard
  if (currentUser.Role === "Student") {
    redirect("/student/dashboard");
  }

  // Only allow Admin and Staff
  if (currentUser.Role !== "Administrator" && currentUser.Role !== "Staff") {
    redirect("/");
  }

  return <AdminLayoutClient currentUser={currentUser}>{children}</AdminLayoutClient>;
}