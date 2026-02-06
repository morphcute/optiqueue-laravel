// src/app/api/users/route.ts - ✅ FIXED COUNTER JOIN
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export const dynamic = "force-dynamic";

// ✅ GET /api/users - FIXED COUNTER JOIN
export async function GET() {
  try {
    const rows = await prisma.$queryRaw<
      Array<{
        UserID: number;
        Name: string;
        Email: string;
        Role: string;
        status: string;
        counterName: string | null;
      }>
    >`
      SELECT 
        u."UserID", 
        u."Name", 
        u."Email", 
        u."Role", 
        u."status", 
        COALESCE(c."Name", NULL) as "counterName"
      FROM "users" u
      LEFT JOIN "counters" c ON u."AssignedCounterID" = c."CountersID"
      ORDER BY u."UserID" ASC
    `;
    
    return NextResponse.json({ users: rows || [] });
  } catch (err) {
    console.error("Error fetching users:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// POST remains the same ✅
export async function POST(req: Request) {
  try {
    const { name, email, password, role, assignedCounterId } = await req.json();

    if (!name || !email || !password || !role) {
      return NextResponse.json(
        { error: "All fields are required" },
        { status: 400 }
      );
    }

    if (role === "Staff" && !assignedCounterId) {
      return NextResponse.json(
        { error: "Staff users must be assigned to a counter" },
        { status: 400 }
      );
    }

    const dup = await prisma.$queryRaw<Array<{ UserID: number }>>`
      SELECT "UserID" FROM "users" 
      WHERE LOWER("Name") = LOWER(${name}) OR LOWER("Email") = LOWER(${email})
    `;
    
    if (dup.length > 0) {
      return NextResponse.json(
        { error: "User with same name or email already exists" },
        { status: 409 }
      );
    }

    if (assignedCounterId) {
      const taken = await prisma.$queryRaw<Array<{ UserID: number }>>`
        SELECT "UserID" FROM "users" 
        WHERE "AssignedCounterID" = ${Number(assignedCounterId)} 
          AND "status" = 'Active'
      `;
      
      if (taken.length > 0) {
        return NextResponse.json(
          { error: "Counter already assigned to another user" },
          { status: 409 }
        );
      }
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const username = email.split("@")[0];
    const counterValue = role === "Administrator" && !assignedCounterId
      ? 0
      : Number(assignedCounterId || 0);

    // Explicitly set queue_credits to 5 for new users
    await prisma.$executeRaw`
      INSERT INTO "users" ("Name", "Username", "Password", "Email", "Role", "AssignedCounterID", "status", "queue_credits")
      VALUES (${name}, ${username}, ${hashedPassword}, ${email}, ${role}, ${counterValue}, 'Active', 5)
    `;

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Error adding user:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
