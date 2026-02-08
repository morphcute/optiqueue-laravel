// src/app/display/users-ticket/page.tsx
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import GenerateTicketClient from "./GenerateTicketClient";

export default async function GenerateTicketPage() {
  const session = await auth();

  // Not logged in → go to login with callbackUrl so we can come back here
  if (!session?.user?.email) {
    redirect(`/?callbackUrl=${encodeURIComponent("/display/users-ticket")}`);
  }

  const email = session.user.email;

  const dbUser = await prisma.user.findFirst({
    where: { Email: email, status: "Active" },
  });

  const role = dbUser?.Role ?? "Student";
  const normalizedRole = role.toUpperCase();

  const allowedRoles = ["ADMINISTRATOR", "STAFF", "ADMIN"];

  if (!allowedRoles.includes(normalizedRole)) {
    redirect("/unauthorized");
  }

  return <GenerateTicketClient />;
}
