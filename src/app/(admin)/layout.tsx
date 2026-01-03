// src/app/(admin)/layout.tsx
import { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getCurrentQueueUser } from "@/lib/auth";
import AdminLayoutClient from "./layout.client";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const currentUser = await getCurrentQueueUser(); // type: User | null

  if (!currentUser) {
    redirect("/");
  }

  const role = currentUser.Role;

  if (role === "Student" || role === "student") {
    redirect("/student/dashboard");
  }

  if (role !== "Administrator" && role !== "Staff" && role !== "Admin") {
    redirect("/");
  }

  return (
    <AdminLayoutClient currentUser={currentUser}>
      {children}
    </AdminLayoutClient>
  );
}
