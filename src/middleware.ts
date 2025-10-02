import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import jwt from "jsonwebtoken";

// ✅ protected routes
const protectedRoutes = ["/dashboard", "/users", "/video-advertisement"];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Skip if not a protected route
  if (!protectedRoutes.some((route) => pathname.startsWith(route))) {
    return NextResponse.next();
  }

  // Get token from cookies
  const token = req.cookies.get("session_token")?.value;

  if (!token) {
    return NextResponse.redirect(new URL("/auth/login", req.url));
  }

  try {
    // Verify token
    jwt.verify(token, process.env.JWT_SECRET ?? "default_secret");
    return NextResponse.next();
  } catch (err) {
    console.error("Invalid token:", err);
    return NextResponse.redirect(new URL("/auth/login", req.url));
  }
}

// ✅ apply middleware to these routes only
export const config = {
  matcher: ["/dashboard/:path*", "/users/:path*", "/video-advertisement/:path*"],
};
