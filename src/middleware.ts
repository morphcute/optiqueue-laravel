// src/middleware.ts
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico).*)",
  ],
};

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Protected routes that require authentication
  const protectedRoutes = ["/display/users-ticket"];
  
  const isProtectedRoute = protectedRoutes.some(route => 
    pathname.startsWith(route)
  );

  if (isProtectedRoute) {
    console.log("🔍 Checking protected route:", pathname);
    
    // Use getToken - works in Edge Runtime (no Prisma needed!)
    const token = await getToken({ 
      req, 
      secret: process.env.NEXTAUTH_SECRET 
    });
    
    // DEBUG LOGGING
    console.log("🔍 Middleware check:", {
      pathname,
      hasToken: !!token,
      role: token?.role,
      email: token?.email,
    });
    
    // Check if user is authenticated
    if (!token) {
      console.log("❌ No token - redirecting to login");
      const loginUrl = new URL("/", req.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Check if user has the required role (handle both cases)
    const allowedRoles = ["Administrator", "Staff", "ADMINISTRATOR", "STAFF", "Admin", "ADMIN"];
    const userRole = token.role as string;
    
    console.log("🔐 Role check:", {
      userRole,
      allowed: allowedRoles.includes(userRole)
    });
    
    if (!userRole || !allowedRoles.includes(userRole)) {
      console.log("❌ Unauthorized role - redirecting to home");
      return NextResponse.redirect(new URL("/unauthorized", req.url));
    }
    
    console.log("✅ Access granted to:", pathname);
  }

  return NextResponse.next();
}
