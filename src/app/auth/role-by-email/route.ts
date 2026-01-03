// src/app/api/auth/role-by-email/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const { email } = (await request.json()) as { email?: string };
    if (!email) {
      return NextResponse.json({ role: null }, { status: 400 });
    }

    const user = await prisma.user.findFirst({
      where: { Email: email, status: "Active" },
      select: { Role: true },
    });

    return NextResponse.json({ role: user?.Role ?? null });
  } catch (error) {
    console.error("role-by-email error:", error);
    return NextResponse.json({ role: null }, { status: 500 });
  }
}
