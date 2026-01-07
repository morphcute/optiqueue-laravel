import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

export const config = {
  matcher: ["/display/users-ticket"],
};

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  console.log("🟣 MIDDLEWARE HIT:", pathname);

  const protectedRoutes = ["/display/users-ticket"];
  const isProtectedRoute = protectedRoutes.some((route) =>
    pathname.startsWith(route),
  );

  if (!isProtectedRoute) {
    console.log("🟣 Not protected, allowing");
    return NextResponse.next();
  }

  try {
    const token = await getToken({
      req,
      secret: process.env.NEXTAUTH_SECRET,
      secureCookie: process.env.NODE_ENV === "production",
    });

    console.log("🟣 Token:", {
      hasToken: !!token,
      role: token?.role,
      email: token?.email,
    });

    // No token → send to login with callbackUrl
    if (!token) {
      console.log("🟣 No token, redirecting to / with callbackUrl");
      const loginUrl = new URL("/", req.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }

    const rawRole = token.role as string | undefined;
    const normalizedRole = rawRole?.toUpperCase() ?? "";
    const allowedRoles = ["ADMINISTRATOR", "STAFF", "ADMIN"];

    console.log("🟣 Role check:", {
      rawRole,
      normalizedRole,
      allowed: allowedRoles.includes(normalizedRole),
    });

    if (!normalizedRole || !allowedRoles.includes(normalizedRole)) {
      console.log("🟣 Unauthorized, redirecting to /unauthorized");
      return NextResponse.redirect(new URL("/unauthorized", req.url));
    }

    console.log("🟣 Authorized, allowing request");
    return NextResponse.next();
  } catch (error) {
    console.error("🟣 Middleware error:", error);
    const loginUrl = new URL("/", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }
}
