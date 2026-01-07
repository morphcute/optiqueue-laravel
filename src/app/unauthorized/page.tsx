// src/app/unauthorized/page.tsx
import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { auth } from "@/auth";
import { redirect } from "next/navigation";

export default async function UnauthorizedPage() {
  // Check if user is logged in
  const session = await auth();
  
  // If user is Administrator or Staff, they shouldn't be here
  if (session?.user) {
    const role = (session.user as any).role as string;
    const allowedRoles = ["Administrator", "Staff", "ADMINISTRATOR", "STAFF", "Admin", "ADMIN"];
    
    if (allowedRoles.includes(role)) {
      // If they ARE authorized, redirect them away from this page
      redirect("/display/users-ticket");
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100 to-slate-200 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white dark:bg-slate-800 rounded-2xl shadow-2xl p-8 border border-slate-200 dark:border-slate-700 text-center">
        <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="w-8 h-8 text-red-600 dark:text-red-400" />
        </div>
        
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
          Access Denied
        </h1>
        
        <p className="text-slate-600 dark:text-slate-400 mb-6">
          This page is restricted to <span className="font-semibold text-red-600 dark:text-red-400">Staff</span> and <span className="font-semibold text-red-600 dark:text-red-400">Administrators</span> only.
        </p>
        
        <div className="space-y-3">
          <Link 
            href="/"
            className="block w-full bg-gradient-to-r from-red-800 to-red-900 hover:from-red-700 hover:to-red-800 text-white px-6 py-3 rounded-lg font-bold transition-all duration-200"
          >
            Go to Home
          </Link>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-500 mt-6">
          If you believe this is an error, please contact your administrator.
        </p>
      </div>
    </div>
  );
}
