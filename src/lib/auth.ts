// src/lib/auth.ts
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import type { User } from "@prisma/client";

export async function getCurrentUser(): Promise<User | null> {
  try {
    const store = await cookies();
    const token = store.get("session_token")?.value;
    
    if (!token) {
      return null;
    }

    const session = await prisma.session.findFirst({
      where: { 
        session_token: token,
        expires_at: {
          gte: new Date() // Only get sessions that haven't expired
        }
      },
      include: { user: true },
    });

    if (!session) {
      return null;
    }

    return session.user;
  } catch (error) {
    console.error("Error getting current user:", error);
    return null;
  }
}

// Alternative: Create a getServerSession function if you need session data too
export async function getServerSession() {
  try {
    const store = await cookies();
    const token = store.get("session_token")?.value;
    
    if (!token) {
      return null;
    }

    const session = await prisma.session.findFirst({
      where: { 
        session_token: token,
        expires_at: {
          gte: new Date()
        }
      },
      include: { user: true },
    });

    if (!session) {
      return null;
    }

    return {
      user: session.user,
      sessionToken: session.session_token,
      expiresAt: session.expires_at,
    };
  } catch (error) {
    console.error("Error getting server session:", error);
    return null;
  }
}