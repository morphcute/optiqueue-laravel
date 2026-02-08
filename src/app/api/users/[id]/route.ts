// src/app/api/users/[id]/route.ts - ✅ POSTGRESQL FIXED
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { logAction } from "@/lib/logger";

export const dynamic = "force-dynamic"; // ✅ Vercel serverless

type Ctx = { params: Promise<{ id: string }> };

// ✅ GET user by ID
export async function GET(req: Request, context: Ctx) {
  try {
    const { id } = await context.params;
    const rows = await prisma.$queryRaw<
      Array<{
        UserID: number;
        Name: string;
        Username: string;
        Email: string;
        Role: string;
        AssignedCounterID: number;
        status: string;
        is_suspended: boolean;
        suspended_until: Date | null;
      }>
    >`
      SELECT u."UserID", u."Name", u."Username", u."Email", u."Role", u."AssignedCounterID", u."status", u."is_suspended", u."suspended_until"
      FROM "users" u 
      WHERE u."UserID" = ${Number(id)}
    `;
    
    if (!rows || rows.length === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    return NextResponse.json({ user: rows[0] });
  } catch (err) {
    console.error("Error fetching user:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// ✅ UPDATE user
export async function PUT(req: Request, context: Ctx) {
  try {
    const { id } = await context.params;
    const { 
      name, 
      username, 
      email, 
      role, 
      assignedCounterId, 
      oldPassword, 
      newPassword, 
      isSuspended, 
      suspendedUntil,
      status, // New field to allow explicit status update
      forcePasswordChange // New flag to bypass oldPassword check
    } = await req.json();

    if (!name || !username || !email || !role) {
      return NextResponse.json({ error: "Name, username, email, and role are required" }, { status: 400 });
    }

    // Check old password only if NOT forced and oldPassword is provided/needed
    // If forcePasswordChange is true (admin action), skip oldPassword check
    if (!forcePasswordChange && newPassword && !oldPassword?.trim()) {
      return NextResponse.json({ error: "Old password is required to change password" }, { status: 400 });
    }

    // ✅ Verify old password if provided and not forced
    if (!forcePasswordChange && oldPassword) {
      const rows = await prisma.$queryRaw<Array<{ Password: string }>>`
        SELECT "Password" FROM "users" WHERE "UserID" = ${Number(id)}
      `;
      
      if (!rows?.length) return NextResponse.json({ error: "User not found" }, { status: 404 });

      const storedHash = rows[0].Password;
      const match = await bcrypt.compare(oldPassword, storedHash);
      if (!match) return NextResponse.json({ error: "Old password is incorrect" }, { status: 401 });
    }

    // ✅ Prevent duplicate email (case-insensitive)
    const existing = await prisma.$queryRaw<Array<{ UserID: number }>>`
      SELECT "UserID" FROM "users" 
      WHERE (LOWER("Email") = LOWER(${email}) OR LOWER("Username") = LOWER(${username}))
      AND "UserID" != ${Number(id)}
    `;
    
    if (existing.length > 0) {
      return NextResponse.json({ error: "Email or Username already exists" }, { status: 409 });
    }

    // ✅ Prevent assigning same counter
    if (assignedCounterId) {
      const counterCheck = await prisma.$queryRaw<Array<{ UserID: number }>>`
        SELECT "UserID" FROM "users" 
        WHERE "AssignedCounterID" = ${Number(assignedCounterId)} 
          AND "UserID" != ${Number(id)} 
          AND "status" = 'Active'
      `;
      
      if (counterCheck.length > 0) {
        return NextResponse.json({ error: "This counter is already assigned" }, { status: 409 });
      }
    }

    const counterValue = assignedCounterId ? Number(assignedCounterId) : 0;
    const isSuspendedValue = isSuspended === true;
    const suspendedUntilValue = suspendedUntil ? new Date(suspendedUntil) : null;
    
    // Allow explicit status update if provided, otherwise default to existing behavior (usually 'Active' or unchanged)
    // But since we are using raw SQL, we need to know the current status if we don't want to change it.
    // However, the frontend usually sends the current status or the new one.
    // If 'status' is provided in body, use it. Otherwise, we might need to fetch it or just not update it.
    // Let's assume if status is provided, we update it.
    // Wait, the previous code didn't update status explicitly in the query.
    // Let's fetch current status if not provided, or better, just include "status" in the update if provided.
    
    let statusValue = status;
    if (!statusValue) {
       // Fetch current status if not provided to avoid overwriting with null/undefined if we add it to query
       const current = await prisma.$queryRaw<Array<{ status: string }>>`SELECT "status" FROM "users" WHERE "UserID" = ${Number(id)}`;
       statusValue = current[0]?.status || 'Active';
    }

    if (newPassword?.trim()) {
      const hashedPassword = await bcrypt.hash(newPassword, 10);
      await prisma.$executeRaw`
        UPDATE "users" 
        SET "Name" = ${name}, "Username" = ${username}, "Email" = ${email}, "Role" = ${role}, 
            "AssignedCounterID" = ${counterValue}, "Password" = ${hashedPassword},
            "is_suspended" = ${isSuspendedValue}, "suspended_until" = ${suspendedUntilValue},
            "status" = ${statusValue}
        WHERE "UserID" = ${Number(id)}
      `;
      // Log password change and update
      logAction(Number(id), "UPDATE_PROFILE", { 
        name, role, counterId: counterValue, status: statusValue, passwordChanged: true 
      });
    } else {
      await prisma.$executeRaw`
        UPDATE "users" 
        SET "Name" = ${name}, "Username" = ${username}, "Email" = ${email}, "Role" = ${role}, 
            "AssignedCounterID" = ${counterValue},
            "is_suspended" = ${isSuspendedValue}, "suspended_until" = ${suspendedUntilValue},
            "status" = ${statusValue}
        WHERE "UserID" = ${Number(id)}
      `;
      // Log update
      logAction(Number(id), "UPDATE_PROFILE", { 
        name, role, counterId: counterValue, status: statusValue 
      });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Error updating user:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// ✅ DELETE user (requires Administrator password)
export async function DELETE(req: Request, context: Ctx) {
  try {
    const { id } = await context.params;
    const { adminPassword } = await req.json();

    if (!adminPassword?.trim()) {
      return NextResponse.json({ error: "Administrator password required" }, { status: 400 });
    }

    // ✅ Check if an Administrator exists
    const admins = await prisma.$queryRaw<
      Array<{ Password: string }>
    >`
      SELECT "Password" FROM "users" WHERE "Role" = 'Administrator'
    `;
    
    if (!admins || admins.length === 0) {
      return NextResponse.json({ error: "No Administrator account found" }, { status: 500 });
    }

    // ✅ Validate against ANY admin account
    let validAdmin = false;
    for (const admin of admins) {
      if (await bcrypt.compare(adminPassword, admin.Password)) {
        validAdmin = true;
        break;
      }
    }
    if (!validAdmin) {
      return NextResponse.json({ error: "Invalid Administrator password" }, { status: 403 });
    }

    // ✅ Check target user
    const rows = await prisma.$queryRaw<
      Array<{ Role: string }>
    >`
      SELECT "Role" FROM "users" WHERE "UserID" = ${Number(id)}
    `;
    
    if (!rows?.length) return NextResponse.json({ error: "User not found" }, { status: 404 });

    if (rows[0].Role === "Administrator") {
      return NextResponse.json({ error: "Cannot delete Administrator account" }, { status: 403 });
    }

    // ✅ Free counter (set to 0 instead of NULL)
    await prisma.$executeRaw`
      UPDATE "users" SET "AssignedCounterID" = 0 WHERE "UserID" = ${Number(id)}
    `;

    // ✅ Delete user
    await prisma.$executeRaw`
      DELETE FROM "users" WHERE "UserID" = ${Number(id)}
    `;

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Error deleting user:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
