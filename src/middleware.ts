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

  console.log("🟣 MIDDLEWARE HIT:", pathname, "isProd:", isProd);

  const token = await getToken({
    req,
    secret: process.env.NEXTAUTH_SECRET,
    secureCookie: isProd,
    // In dev, explicitly use the non-secure cookie name; in prod let NextAuth
    // resolve the __Secure- prefixed cookie name.
    ...(isProd ? {} : { cookieName: "next-auth.session-token" }),
  });

  console.log("🟣 Token summary:", {
    hasToken: !!token,
    role: token?.role,
    email: token?.email,
  });

  // Not logged in → go to login with callbackUrl
  if (!token) {
    console.log("🟣 No token, redirecting to / with callbackUrl");
    const loginUrl = new URL("/", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const rawRole = token.role as string | undefined;
  const normalizedRole = rawRole?.toUpperCase() ?? "";
  const allowedRoles = ["ADMINISTRATOR", "STAFF", "ADMIN"];

  if (!allowedRoles.includes(normalizedRole)) {
    console.log("🟣 Non-staff role, redirecting to /unauthorized");
    return NextResponse.redirect(new URL("/unauthorized", req.url));
  }

  console.log("🟣 Authorized staff/admin, allowing request");
  return NextResponse.next();
}
