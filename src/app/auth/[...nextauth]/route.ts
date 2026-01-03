// ============================================
// FILE: src/app/api/auth/[...nextauth]/route.ts
// ============================================
export const runtime = "nodejs"; // also force Node here

import { handlers } from "@/auth";

export const { GET, POST } = handlers;
