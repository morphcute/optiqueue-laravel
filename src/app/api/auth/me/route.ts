import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import type { RowDataPacket } from "mysql2";
import jwt from "jsonwebtoken";

export async function GET(req: Request) {
  try {
    // ✅ Get cookies from request
    const cookie = req.headers.get("cookie") || "";
    const cookies = Object.fromEntries(
      cookie.split(";").map((c) => {
        const [key, ...v] = c.trim().split("=");
        return [key, decodeURIComponent(v.join("="))];
      })
    );

    const token = cookies["session_token"];
    if (!token) {
      return NextResponse.json({ error: "Not logged in" }, { status: 401 });
    }

    // ✅ Verify JWT
    let decoded: any;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET ?? "default_secret");
    } catch (err) {
      console.error("JWT verification failed:", err);
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    // ✅ Optional: Re-fetch user from DB (to get latest info)
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT UserID, Name, Role, AssignedCounterID, Email
       FROM users
       WHERE UserID = ? LIMIT 1`,
      [decoded.id]
    );

    if (!rows || rows.length === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json(rows[0]); // ✅ return user info
  } catch (err) {
    console.error("Auth me error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
