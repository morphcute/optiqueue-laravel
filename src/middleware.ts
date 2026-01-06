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
    console.log("🔍 Middleware - Checking protected route:", pathname);
    
    try {
      const token = await getToken({ 
        req, 
        secret: process.env.NEXTAUTH_SECRET,
        secureCookie: process.env.NODE_ENV === "production",
      });
      
      console.log("🔍 Token check:", {
        hasToken: !!token,
        role: token?.role,
        email: token?.email,
        pathname,
      });
      
      // If no token, redirect to login
      if (!token) {
        console.log("❌ No token - redirecting to login with callbackUrl");
        const loginUrl = new URL("/", req.url);
        loginUrl.searchParams.set("callbackUrl", pathname);
        return NextResponse.redirect(loginUrl);
      }

      // Check role
      const allowedRoles = ["Administrator", "Staff", "ADMINISTRATOR", "STAFF", "Admin", "ADMIN"];
      const userRole = token.role as string;
      
      console.log("🔐 Role check:", { 
        userRole, 
        isAllowed: allowedRoles.includes(userRole) 
      });
      
      if (!userRole || !allowedRoles.includes(userRole)) {
        console.log("❌ Unauthorized role - redirecting to unauthorized");
        return NextResponse.redirect(new URL("/unauthorized", req.url));
      }
      
      console.log("✅ Access granted - allowing request");
      // IMPORTANT: Let the request through!
      return NextResponse.next();
      
    } catch (error) {
      console.error("❌ Middleware error:", error);
      const loginUrl = new URL("/", req.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  // Allow all non-protected routes
  return NextResponse.next();
}
