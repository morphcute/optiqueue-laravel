import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import type { RowDataPacket } from "mysql2";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export async function POST(req: Request) {
  try {
    const { username, password } = await req.json();

    // ✅ find user in DB
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT UserID, Name, Username, Password, Role, Email
       FROM users
       WHERE Username = ? OR Email = ?
       LIMIT 1`,
      [username, username]
    );

    if (!rows || rows.length === 0) {
      return NextResponse.json({ error: "Invalid username or password" }, { status: 401 });
    }

    const user = rows[0];

    // ✅ verify password
    const isPasswordValid = await bcrypt.compare(password, user.Password);
    if (!isPasswordValid) {
      return NextResponse.json({ error: "Invalid username or password" }, { status: 401 });
    }

    // ✅ create JWT
    const token = jwt.sign(
      {
        id: user.UserID,
        name: user.Name,
        role: user.Role,
        email: user.Email,
      },
      process.env.JWT_SECRET ?? "default_secret", // fallback secret
      {
        expiresIn: process.env.JWT_EXPIRES_IN || "1d",
      } as jwt.SignOptions
    );

    // ✅ set cookie
    const response = NextResponse.json({ success: true });
    response.cookies.set("session_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24, // 1 day
    });

    return response;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
