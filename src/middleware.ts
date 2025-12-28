import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

// ✅ Allow everything, no auth check
export default function middleware(req: NextRequest) {
  return NextResponse.next();
}

// ✅ Disable route matcher (or remove entirely)
export const config = {
  matcher: [],
};
