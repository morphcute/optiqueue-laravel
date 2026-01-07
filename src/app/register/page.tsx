// src/app/register/page.tsx
import { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { RegistrationForm } from "@/components/registration-form";
import {
  sendRegistrationPendingEmail,
  notifyAdminNewRegistration,
} from "@/lib/email";

export const metadata: Metadata = {
  title: "Student Registration | OptiQueue",
};

export const dynamic = "force-dynamic";

async function registerAction(formData: FormData) {
  "use server";

  const name = formData.get("name") as string;
  const email = formData.get("email") as string;
  const username = formData.get("username") as string;
  const password = formData.get("password") as string;
  const birthday = formData.get("birthday") as string;
  const aid = formData.get("aid") as string;

  if (!name || !email || !username || !password || !birthday || !aid) {
    return { error: "All fields are required" };
  }

  if (password.length < 8) {
    return { error: "Password must be at least 8 characters long" };
  }

  try {
    const birthdayDate = new Date(birthday + "T00:00:00.000Z");

    const studentInList = await prisma.studentList.findFirst({
      where: {
        fullName: {
          equals: name.trim(),
          mode: "insensitive",
        },
        birthday: {
          gte: new Date(birthday + "T00:00:00.000Z"),
          lt: new Date(birthday + "T23:59:59.999Z"),
        },
        aid: {
          equals: aid.trim(),
          mode: "insensitive",
        },
        status: "active",
      },
    });

    if (!studentInList) {
      return {
        error: "not_in_list",
        message:
          "This student is not in the Student List. Please make sure your Full Name, Birthday, and Student ID Number are correct and match the school records.",
      };
    }

    const existingUsername = await prisma.user.findFirst({
      where: { Username: username },
    });
    if (existingUsername) {
      return {
        error: "Username already exists. Please choose a different username.",
      };
    }

    const existingEmail = await prisma.user.findFirst({
      where: { Email: email },
    });
    if (existingEmail) {
      return {
        error:
          "Email already registered. Please use a different email or sign in.",
      };
    }

    const existingAID = await prisma.pendingUser.findFirst({
      where: { aid: aid.trim() },
    });
    if (existingAID) {
      return {
        error: "This Student ID is already registered or pending approval.",
      };
    }

    const pendingUsername = await prisma.pendingUser.findFirst({
      where: { username },
    });
    if (pendingUsername) {
      return {
        error: "A registration with this username is already pending approval.",
      };
    }

    const pendingEmail = await prisma.pendingUser.findFirst({
      where: { email },
    });
    if (pendingEmail) {
      return {
        error: "A registration with this email is already pending approval.",
      };
    }

    const hashed = await bcrypt.hash(password, 10);

    await prisma.pendingUser.create({
      data: {
        name,
        email,
        username,
        password: hashed,
        birthday: birthdayDate,
        aid: aid.trim(),
        status: "pending",
      },
    });

    await sendRegistrationPendingEmail(email, name);
    await notifyAdminNewRegistration(name, email);

    revalidatePath("/");
    return { success: true, pending: true };
  } catch (error) {
    console.error("Registration error:", error);
    return {
      error: "An error occurred during registration. Please try again.",
    };
  }
}

// 👇 This React component must be the default export
const defaultSettings = {
  title: "Welcome to OptiQueue",
  registerHeading: "Student Registration",
  registerSubtext:
    "Join OptiQueue and say goodbye to long waiting lines at school service counters",
  bannerText: "Smart, real-time queuing for modern schools.",
  footerText: "© 2026 OptiQueue. All rights reserved.",
  primaryColor: "#3b82f6",
  accentColor: "#10b981",
};

export default async function RegisterPage() {
  const dbSettings = await prisma.loginSettings.findUnique({
    where: { id: 1 },
  });

  const settings = dbSettings
    ? {
        title: dbSettings.title,
        registerHeading: dbSettings.registerHeading,
        registerSubtext: dbSettings.registerSubtext,
        bannerText: dbSettings.bannerText,
        footerText: dbSettings.footerText,
        primaryColor: dbSettings.primaryColor,
        accentColor: dbSettings.accentColor,
      }
    : defaultSettings;

  return (
    <div className="relative min-h-screen flex items-center justify-center px-4 py-12">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-100 via-blue-50 to-gray-100 dark:from-gray-900 dark:via-slate-900 dark:to-gray-950" />

      {/* Subtle pattern */}
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAwIDEwIEwgNDAgMTAgTSAxMCAwIEwgMTAgNDAgTSAwIDIwIEwgNDAgMjAgTSAyMCAwIEwgMjAgNDAgTSAwIDMwIEwgNDAgMzAgTSAzMCAwIEwgMzAgNDAiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzAwMCIgc3Ryb2tlLW9wYWNpdHk9IjAuMDIiIHN0cm9rZS13aWR0aD0iMSIvPjwvcGF0dGVybj48L2RlZnM+PHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsbD0idXJsKCNncmlkKSIvPjwvc3ZnPg==')] opacity-60" />

      <div className="relative z-10 w-full max-w-6xl grid lg:grid-cols-2 gap-12 items-center">
        {/* Left side - you can put marketing content here */}
        <div className="hidden lg:block space-y-8">{/* ... */}</div>

        {/* Right side - Registration form */}
        <div className="w-full">
          <RegistrationForm registerAction={registerAction} />

          <p className="lg:hidden mt-6 text-center text-sm text-gray-600 dark:text-gray-400">
            {settings.bannerText}
          </p>

          <p className="mt-4 text-center text-xs text-gray-500 dark:text-gray-400">
            {settings.footerText}
          </p>
        </div>
      </div>
    </div>
  );
}
