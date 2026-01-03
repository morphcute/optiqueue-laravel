// ============================================
// FILE: src/auth.ts
// ============================================
export const runtime = "nodejs"; // ⬅ ensure Node runtime, not edge

import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import type { PrismaClient } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

// Map Prisma models used by NextAuth (AuthUser etc.)
const authPrisma = {
  user: prisma.authUser,
  account: prisma.authAccount,
  session: prisma.authSession,
  verificationToken: prisma.verificationToken,
} as unknown as PrismaClient;

// Wrap adapter in a small helper and cast to any to avoid TS version conflict
const adapter = PrismaAdapter(authPrisma) as any;

export const { handlers, signIn, signOut, auth } = NextAuth({
  // 👇 use the relaxed adapter type
  adapter,
  session: { strategy: "jwt" },
  pages: {
    signIn: "/",
    error: "/",
  },
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      allowDangerousEmailAccountLinking: true,
    }),

Credentials({
  name: "credentials",
  credentials: {
    email: { label: "Email", type: "email" },      // login with Email (not Username)
    password: { label: "Password", type: "password" },
  },
  async authorize(credentials) {
    if (!credentials?.email || !credentials?.password) {
      throw new Error("Invalid credentials");
    }

    // 🔹 Use your legacy User table
    const user = await prisma.user.findFirst({
      where: { Email: credentials.email as string }, // capital E from Prisma schema
    });

    if (!user || !user.Password) {
      throw new Error("Invalid credentials");
    }

    const isCorrectPassword = await bcrypt.compare(
      credentials.password as string,
      user.Password
    );

    if (!isCorrectPassword) {
      throw new Error("Invalid credentials");
    }

    // 🔹 Map User -> session user
    return {
      id: String(user.UserID),
      email: user.Email,
      name: user.Name,
      role: user.Role,
    };
  },
}),


  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as any).role;
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
      }
      return session;
    },
  },
});
