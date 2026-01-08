// src/auth.ts
export const runtime = "nodejs";

import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import type { PrismaClient } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

const authPrisma = {
  user: prisma.authUser,
  account: prisma.authAccount,
  session: prisma.authSession,
  verificationToken: prisma.verificationToken,
} as unknown as PrismaClient;

const adapter = PrismaAdapter(authPrisma) as any;

const isProd = process.env.NODE_ENV === "production";
const cookiePrefix = isProd ? "__Secure-" : "";

// IMPORTANT: keep cookie name and options compatible with next-auth/jwt getToken
export const { handlers, signIn, signOut, auth } = NextAuth({
  adapter,
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },
  pages: {
    signIn: "/",
    error: "/?error=not_registered",
  },
  trustHost: true,

  cookies: {
    sessionToken: {
      name: `${cookiePrefix}next-auth.session-token`,
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        // For localhost, this will be false so Chrome sends the cookie over HTTP
        secure: isProd,
      },
    },
  },

  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      allowDangerousEmailAccountLinking: true,
      profile(profile) {
        return {
          id: profile.sub,
          email: profile.email,
          name: profile.name,
          image: profile.picture,
          role: "Student",
        };
      },
    }),

    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Invalid credentials");
        }

        const user = await prisma.user.findFirst({
          where: {
            Email: credentials.email as string,
            status: "Active",
          },
        });

        if (!user || !user.Password) {
          throw new Error("Invalid credentials");
        }

        const isCorrectPassword = await bcrypt.compare(
          credentials.password as string,
          user.Password,
        );

        if (!isCorrectPassword) {
          throw new Error("Invalid credentials");
        }

        return {
          id: String(user.UserID),
          email: user.Email,
          name: user.Name,
          role: user.Role,
        };
      },
    }),
  ] as any,

  callbacks: {
    async signIn({ user, account }) {
      if (!user.email) return false;

      if (account?.provider === "google") {
        const existingUser = await prisma.user.findFirst({
          where: {
            Email: user.email,
            status: "Active",
          },
        });

        if (!existingUser) {
          return false;
        }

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
        } catch (error) {
          console.error("Error syncing user data:", error);
        }
      }

      return true;
    },

    async jwt({ token, user, account }) {
      if (user) {
        if (account?.provider === "credentials") {
          token.id = user.id || "";
          token.role = (user as any).role;
        } else {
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
            token.id = user.id || "";
            token.role = (user as any).role || "Student";
          }
        }
      }

      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.id as string;
        (session.user as any).role = token.role as string;
      }
      return session;
    },
  },
});
