// src/middleware.ts
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

// Node runtime is safer with Prisma in the project
export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
  runtime: "nodejs",
};

export function middleware(req: NextRequest) {
  return NextResponse.next();
}
