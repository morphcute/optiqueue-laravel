// ============================================
// FILE: src/middleware.ts (UPDATED)
// Enhanced middleware with route protection
// ============================================

import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { auth } from "@/auth";

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico).*)",
    "/display/users-ticket/:path*"
  ],
  runtime: "nodejs",
};

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Protected routes that require authentication
  const protectedRoutes = ["/display/users-ticket"];
  
  const isProtectedRoute = protectedRoutes.some(route => 
    pathname.startsWith(route)
  );

  if (isProtectedRoute) {
    const session = await auth();
    
    // Check if user is authenticated
    if (!session?.user) {
      const loginUrl = new URL("/", req.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Check if user has the required role
    const allowedRoles = ["Administrator", "Staff"];
    if (!session.user.role || !allowedRoles.includes(session.user.role)) {
      // Redirect to unauthorized page or home
      return NextResponse.redirect(new URL("/unauthorized", req.url));
    }
  }

  return NextResponse.next();
}