// src/app/api/forgot-password/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";
import { Resend } from "resend";

export const runtime = "nodejs";

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(request: Request) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json(
        { error: "Email is required" },
        { status: 400 },
      );
    }

    // Check if there is any user for this email (in your legacy users table)
    const user = await prisma.user.findFirst({
      where: {
        Email: email,
        status: "Active",
      },
    });

    // For security, respond the same even if user doesn't exist
    if (!user) {
      return NextResponse.json({
        message:
          "If an account exists for this email, a reset link has been sent.",
      });
    }

    // Generate raw token (sent to user)
    const rawToken = crypto.randomBytes(32).toString("hex");

    // Hash token to store in DB
    const hashedToken = crypto
      .createHash("sha256")
      .update(rawToken)
      .digest("hex");

    const expires = new Date();
    expires.setHours(expires.getHours() + 1); // 1 hour validity

    // Delete any existing tokens for this email
    await prisma.passwordResetToken.deleteMany({
      where: { email },
    });

    // Store new token (uses your PasswordResetToken model)
    await prisma.passwordResetToken.create({
      data: {
        email,
        token: hashedToken,
        expires,
      },
    });

    const baseUrl =
      process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL;
    const resetUrl = `${baseUrl}/reset-password?token=${rawToken}`;

    // Send email via Resend
    await resend.emails.send({
      from: process.env.EMAIL_FROM || "noreply@optiqueue.netlify.app",
      to: email,
      subject: "Reset your OptiQueue password",
      html: `
        <p>Hello ${user.Name},</p>
        <p>You requested to reset your password for your OptiQueue account.</p>
        <p>Click the link below to set a new password (valid for 1 hour):</p>
        <p><a href="${resetUrl}">${resetUrl}</a></p>
        <p>If you did not request this, you can safely ignore this email.</p>
      `,
    });

    return NextResponse.json({
      message:
        "If an account exists for this email, a reset link has been sent.",
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}
