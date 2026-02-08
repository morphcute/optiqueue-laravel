// src/auth.ts (Updated Credentials Provider)
export const runtime = "nodejs";

import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import type { PrismaClient } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { logAction } from "@/lib/logger";

const authPrisma = {
  user: prisma.authUser,
  account: prisma.authAccount,
  session: prisma.authSession,
  verificationToken: prisma.verificationToken,
} as unknown as PrismaClient;

const adapter = PrismaAdapter(authPrisma) as any;

const isProd = process.env.NODE_ENV === "production";
const cookiePrefix = isProd ? "__Secure-" : "";

export const { handlers, signIn, signOut, auth } = NextAuth({
  adapter,
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },
  pages: {
    signIn: "/",
    error: "/?error=AuthenticationError",
  },
  trustHost: true,

  cookies: {
    sessionToken: {
      name: `${cookiePrefix}next-auth.session-token`,
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: isProd,
      },
    },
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
        identifier: { label: "Email or Username", type: "text" },
        password: { label: "Password", type: "password" },
        loginType: { label: "Login Type", type: "text" },
      },
      async authorize(credentials) {
        try {
          if (!credentials?.identifier || !credentials?.password) {
            return null;
          }

          const loginType = credentials.loginType as string;
          const identifier = credentials.identifier as string;

          // Build the where clause based on login type
          const whereClause =
            loginType === "username"
              ? { Username: identifier }
              : { Email: identifier };

          const user = await prisma.user.findFirst({
            where: {
              ...whereClause,
              status: "Active",
            },
          });

          if (!user || !user.Password) {
            return null;
          }

          const isCorrectPassword = await bcrypt.compare(
            credentials.password as string,
            user.Password,
          );

          if (!isCorrectPassword) {
            return null;
          }

          return {
            id: String(user.UserID),
            email: user.Email,
            name: user.Name,
            role: user.Role,
          };
        } catch (err) {
          console.error("Authorization error:", err);
          return null;
        }
      },
    }),
  ] as any,

  callbacks: {
    async signIn({ user, account }) {
      try {
        if (!user.email) return false;

        // Check if user exists in main User table
        const existingUser = await prisma.user.findFirst({
          where: {
            Email: user.email,
            status: "Active",
          },
        });

        if (!existingUser) {
          console.log("User not registered:", user.email);
          return false;
        }

        // Sync with AuthUser table for OAuth
        if (account?.provider === "google") {
          try {
            await prisma.authUser.upsert({
              where: { email: user.email },
              update: {
                name: existingUser.Name,
                role: existingUser.Role,
              },
              create: {
                id: user.id,
                email: existingUser.Email,
                name: existingUser.Name,
                role: existingUser.Role,
                emailVerified: new Date(),
              },
            });

            // Log login
            await logAction(existingUser.UserID, "LOGIN", { method: "google" });

          } catch (error) {
            console.error("Error syncing user:", error);
            // Don't block login if sync fails
          }
        } else if (account?.provider === "credentials") {
          // Log login
          await logAction(existingUser.UserID, "LOGIN", { method: "credentials" });
        }

        return true;
      } catch (error) {
        console.error("SignIn callback error:", error);
        return false;
      }
    },

    async jwt({ token, user, account }) {
      try {
        if (user) {
          // For credentials login
          if (account?.provider === "credentials") {
            token.id = String(user.id);
            token.role = (user as any).role;
            return token;
          }

          // For OAuth - always fetch from User table
          const legacyUser = await prisma.user.findFirst({
            where: {
              Email: user.email!,
              status: "Active",
            },
          });

          if (legacyUser) {
            token.id = String(legacyUser.UserID);
            token.role = legacyUser.Role;
          } else {
            token.id = String(user.id);
            token.role = "Student";
          }
        }

        return token;
      } catch (error) {
        console.error("JWT callback error:", error);
        return token;
      }
    },

    async session({ session, token }) {
      try {
        if (session.user) {
          (session.user as any).id = token.id as string;
          (session.user as any).role = token.role as string;
        }
        return session;
      } catch (error) {
        console.error("Session callback error:", error);
        return session;
      }
    },
  },
});