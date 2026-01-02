// src/app/register/page.tsx
import { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { RegistrationForm } from "@/components/registration-form";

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

  if (!name || !email || !username || !password) {
    return { error: "All fields are required" };
  }

  if (password.length < 8) {
    return { error: "Password must be at least 8 characters long" };
  }

  try {
    const existingUsername = await prisma.user.findFirst({
      where: { Username: username }
    });

    if (existingUsername) {
      return { error: "Username already exists. Please choose a different username." };
    }

    const existingEmail = await prisma.user.findFirst({
      where: { Email: email }
    });

    if (existingEmail) {
      return { error: "Email already registered. Please use a different email or sign in." };
    }

    const hashed = await bcrypt.hash(password, 10);

    await prisma.user.create({
      data: {
        Name: name,
        Email: email,
        Username: username,
        Password: hashed,
        Role: "Student",
        AssignedCounterID: 0,
        status: "Active",
        LoggedIn: "No",
        total_queues_created: 0,
        total_no_shows: 0,
        total_canceled: 0,
        is_suspended: false,
        queue_credits: 10,
      },
    });

    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Registration error:", error);
    return { error: "An error occurred during registration. Please try again." };
  }
}

const defaultSettings = {
  title: "Welcome to OptiQueue",
  registerHeading: "Student Registration",
  registerSubtext: "Join OptiQueue and say goodbye to long waiting lines at school service counters",
  bannerText: "Smart, real-time queuing for modern schools.",
  footerText: "© 2026 OptiQueue. All rights reserved.",
  primaryColor: "#3b82f6",
  accentColor: "#10b981",
};

export default async function RegisterPage() {
  const dbSettings = await prisma.loginSettings.findUnique({
    where: { id: 1 },
  });

  const settings = dbSettings ? {
    title: dbSettings.title,
    registerHeading: dbSettings.registerHeading,
    registerSubtext: dbSettings.registerSubtext,
    bannerText: dbSettings.bannerText,
    footerText: dbSettings.footerText,
    primaryColor: dbSettings.primaryColor,
    accentColor: dbSettings.accentColor,
  } : defaultSettings;

  return (
    <div className="relative min-h-screen flex items-center justify-center px-4 py-12">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-100 via-blue-50 to-gray-100 dark:from-gray-900 dark:via-slate-900 dark:to-gray-950"></div>
      
      {/* Subtle pattern */}
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAwIDEwIEwgNDAgMTAgTSAxMCAwIEwgMTAgNDAgTSAwIDIwIEwgNDAgMjAgTSAyMCAwIEwgMjAgNDAgTSAwIDMwIEwgNDAgMzAgTSAzMCAwIEwgMzAgNDAiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzAwMCIgc3Ryb2tlLW9wYWNpdHk9IjAuMDIiIHN0cm9rZS13aWR0aD0iMSIvPjwvcGF0dGVybj48L2RlZnM+PHJlY3Qgd2lkdGg9IjEwMCUiIGhlaWdodD0iMTAwJSIgZmlsbD0idXJsKCNncmlkKSIvPjwvc3ZnPg==')] opacity-60"></div>

      <div className="relative z-10 w-full max-w-6xl grid lg:grid-cols-2 gap-12 items-center">
        {/* Left side - Benefits */}
        <div className="hidden lg:block space-y-8">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div 
                className="w-12 h-12 rounded-xl flex items-center justify-center shadow-lg"
                style={{ backgroundColor: settings.primaryColor }}
              >
                <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                </svg>
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{settings.registerHeading}</h1>
              </div>
            </div>
            
            <p className="text-lg text-gray-600 dark:text-gray-300 leading-relaxed">
              {settings.registerSubtext}
            </p>
          </div>

          <div className="space-y-4 pt-4">
            <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Benefits for Students</h3>
            
            <div className="space-y-3">
              <div className="flex items-start gap-4 p-4 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
                <div 
                  className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: `${settings.primaryColor}20` }}
                >
                  <svg 
                    className="w-5 h-5" 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                    style={{ color: settings.primaryColor }}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Virtual Queue Access</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Join queues remotely for registrar, cashier, library, and other services</p>
                </div>
              </div>

              <div className="flex items-start gap-4 p-4 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
                <div 
                  className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: `${settings.accentColor}20` }}
                >
                  <svg 
                    className="w-5 h-5" 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                    style={{ color: settings.accentColor }}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Real-Time Notifications</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Get notified when it's your turn - no need to wait physically in line</p>
                </div>
              </div>

              <div className="flex items-start gap-4 p-4 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
                <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/50 rounded-lg flex items-center justify-center flex-shrink-0">
                  <svg className="w-5 h-5 text-purple-600 dark:text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Save Time</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Check queue status and estimated wait times before heading to the counter</p>
                </div>
              </div>

              <div className="flex items-start gap-4 p-4 bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
                <div className="w-10 h-10 bg-orange-100 dark:bg-orange-900/50 rounded-lg flex items-center justify-center flex-shrink-0">
                  <svg className="w-5 h-5 text-orange-600 dark:text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Queue History</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Track your past transactions and service requests</p>
                </div>
              </div>
            </div>
          </div>

          {/* Banner text from settings */}
          <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
            <p className="text-center text-sm text-gray-600 dark:text-gray-400 italic">
              {settings.bannerText}
            </p>
          </div>
        </div>

        {/* Right side - Registration form */}
        <div className="w-full">
          <RegistrationForm registerAction={registerAction} />
          
          {/* Mobile banner */}
          <p className="lg:hidden mt-6 text-center text-sm text-gray-600 dark:text-gray-400">
            {settings.bannerText}
          </p>
          
          {/* Footer */}
          <p className="mt-4 text-center text-xs text-gray-500 dark:text-gray-400">
            {settings.footerText}
          </p>
        </div>
      </div>
    </div>
  );
}