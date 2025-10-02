// src/app/api/users/route.ts
import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import type { RowDataPacket } from "mysql2";
import bcrypt from "bcryptjs";

// ✅ GET /api/users
export async function GET() {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(`
      SELECT u.UserID, u.Name, u.Email, u.Role, u.status, c.Name as counterName
      FROM users u
      LEFT JOIN counters c ON u.AssignedCounterID = c.CountersID
      ORDER BY u.UserID ASC
    `);
    return NextResponse.json({ users: rows || [] });
  } catch (err) {
    console.error("Error fetching users:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}

// ✅ POST /api/users
export async function POST(req: Request) {
  try {
    const { name, email, password, role, assignedCounterId } = await req.json();

    if (!name || !email || !password || !role) {
      return NextResponse.json({ error: "All fields are required" }, { status: 400 });
    }

    // check duplicate name/email
    const [dup] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM users WHERE Name = ? OR Email = ?",
      [name, email]
    );
    if (dup.length > 0) {
      return NextResponse.json(
        { error: "User with same name or email already exists" },
        { status: 409 }
      );
    }

    // check if counter already taken
    if (assignedCounterId) {
      const [taken] = await pool.query<RowDataPacket[]>(
        "SELECT * FROM users WHERE AssignedCounterID = ? AND status = 'Active'",
        [assignedCounterId]
      );
      if (taken.length > 0) {
        return NextResponse.json(
          { error: "Counter already assigned to another user" },
          { status: 409 }
        );
      }
    }

    // hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // ✅ Generate Username automatically from email (before @)
    const username = email.split("@")[0];

    await pool.query(
      `INSERT INTO users (Name, Username, Password, Email, Role, AssignedCounterID, status)
       VALUES (?, ?, ?, ?, ?, ?, 'Active')`,
      [name, username, hashedPassword, email, role, assignedCounterId || null]
    );

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Error adding user:", err);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }
}
