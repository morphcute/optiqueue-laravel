import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import bcrypt from "bcryptjs";
import type { RowDataPacket } from "mysql2";

// ✅ GET user by ID
export async function GET(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;

    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT UserID, Name, Username, Email, Role, AssignedCounterID, status
       FROM users WHERE UserID = ?`,
      [id]
    );

    if (!rows || rows.length === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ user: rows[0] });
  } catch (err) {
    console.error("Error fetching user:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// ✅ UPDATE user → Require oldPassword for ALL updates
export async function PUT(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const { name, email, role, assignedCounterId, oldPassword, newPassword } = await req.json();

    if (!name || !email || !role) {
      return NextResponse.json({ error: "Name, email, and role are required" }, { status: 400 });
    }

    // 🔒 Require old password for ANY update
    if (!oldPassword || oldPassword.trim() === "") {
      return NextResponse.json({ error: "Old password is required" }, { status: 400 });
    }

    // 🔍 Get current password hash
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT Password FROM users WHERE UserID = ?",
      [id]
    );
    if (!rows || rows.length === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const storedHash = rows[0].Password;

    // 🔑 Verify old password
    const match = await bcrypt.compare(oldPassword, storedHash);
    if (!match) {
      return NextResponse.json({ error: "Old password is incorrect" }, { status: 401 });
    }

    // 🔍 Prevent duplicate email
    const [existing] = await pool.query<RowDataPacket[]>(
      "SELECT UserID FROM users WHERE Email = ? AND UserID != ?",
      [email, id]
    );
    if (existing.length > 0) {
      return NextResponse.json({ error: "Email already exists" }, { status: 409 });
    }

    // 🔍 Prevent assigning to already occupied counter
    if (assignedCounterId) {
      const [counterCheck] = await pool.query<RowDataPacket[]>(
        "SELECT UserID FROM users WHERE AssignedCounterID = ? AND UserID != ? AND status = 'Active'",
        [assignedCounterId, id]
      );
      if (counterCheck.length > 0) {
        return NextResponse.json({ error: "This counter is already assigned to another user" }, { status: 409 });
      }
    }

    // ✅ Hash new password if provided
    if (newPassword && newPassword.trim() !== "") {
      const hashedPassword = await bcrypt.hash(newPassword, 10);
      await pool.query(
        `UPDATE users 
         SET Name = ?, Email = ?, Role = ?, AssignedCounterID = ?, Password = ? 
         WHERE UserID = ?`,
        [name, email, role, assignedCounterId || null, hashedPassword, id]
      );
    } else {
      // ✅ Update everything except password
      await pool.query(
        `UPDATE users 
         SET Name = ?, Email = ?, Role = ?, AssignedCounterID = ? 
         WHERE UserID = ?`,
        [name, email, role, assignedCounterId || null, id]
      );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Error updating user:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
