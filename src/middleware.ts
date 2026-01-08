// src/middleware.ts
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

export const config = {
  matcher: ["/display/users-ticket"],
};

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isProd = process.env.NODE_ENV === "production";

  console.log("🟣 MIDDLEWARE HIT:", pathname);

  const token = await getToken({
    req,
    secret: process.env.NEXTAUTH_SECRET,
    secureCookie: isProd,
    ...(isProd ? {} : { cookieName: "next-auth.session-token" }),
  });

  console.log("🟣 Token summary:", {
    hasToken: !!token,
    role: token?.role,
    email: token?.email,
  });

  // Not logged in → send to login WITH callbackUrl so they come back here after login
  if (!token) {
    console.log("🟣 No token, redirecting to / with callbackUrl");
    const loginUrl = new URL("/", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const rawRole = token.role as string | undefined;
  const normalizedRole = rawRole?.toUpperCase() ?? "";
  const allowedRoles = ["ADMINISTRATOR", "STAFF", "ADMIN"];

  // Wrong role → unauthorized
  if (!allowedRoles.includes(normalizedRole)) {
    console.log("🟣 Non-staff role, redirecting to /unauthorized");
    return NextResponse.redirect(new URL("/unauthorized", req.url));
  }

  // Correct role → allow
  console.log("🟣 Authorized staff/admin, allowing request");
  return NextResponse.next();
}
