// ============================================
// FILE: src/lib/auth.ts
// ============================================
import { auth } from "@/auth";
import type { AuthUser, User } from "@prisma/client";

/**
 * Get the currently authenticated AuthUser (NextAuth users table)
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const session = await auth();

    if (!session?.user?.email) {
      return null;
    }

    const { prisma } = await import("@/lib/prisma");

    const user = await prisma.authUser.findUnique({
      where: { email: session.user.email },
    });

    return user;
  } catch (error) {
    console.error("Error getting current AuthUser:", error);
    return null;
  }
}

/**
 * Get the corresponding queue User (legacy users table)
 * Uses AuthUser.email -> User.Email (not unique, so use findFirst)
 */
export async function getCurrentQueueUser(): Promise<User | null> {
  try {
    const session = await auth();

    if (!session?.user?.email) {
      return null;
    }

    const { prisma } = await import("@/lib/prisma");

    const user = await prisma.user.findFirst({
      where: { Email: session.user.email }, // Email is NOT unique → use findFirst
    });

    return user;
  } catch (error) {
    console.error("Error getting current queue User:", error);
    return null;
  }
}

/**
 * Get the current NextAuth session with user data
 */
export async function getServerSession() {
  try {
    const session = await auth();

    if (!session?.user) {
      return null;
    }

    return session;
  } catch (error) {
    console.error("Error getting server session:", error);
    return null;
  }
}

/**
 * Check if user is authenticated
 */
export async function isAuthenticated(): Promise<boolean> {
  try {
    const session = await auth();
    return !!session?.user;
  } catch (error) {
    console.error("Error checking authentication:", error);
    return false;
  }
}

/**
 * Get user ID from session (AuthUser.id)
 */
export async function getCurrentUserId(): Promise<string | null> {
  try {
    const session = await auth();
    return session?.user?.id || null;
  } catch (error) {
    console.error("Error getting current user ID:", error);
    return null;
  }
}

/**
 * Check if user has a specific role (from AuthUser.role)
 */
export async function hasRole(allowedRoles: string[]): Promise<boolean> {
  try {
    const session = await auth();

    if (!session?.user?.role) {
      return false;
    }

    return allowedRoles.includes(session.user.role);
  } catch (error) {
    console.error("Error checking user role:", error);
    return false;
  }
}

/**
 * Require authentication - throws if not authenticated
 */
export async function requireAuth() {
  const session = await auth();

  if (!session?.user) {
    throw new Error("Unauthorized - Authentication required");
  }

  return session;
}

/**
 * Require specific role - throws if user doesn't have allowed role
 */
export async function requireRole(allowedRoles: string[]) {
  const session = await requireAuth();

  if (!session.user.role || !allowedRoles.includes(session.user.role)) {
    throw new Error(`Unauthorized - Required role: ${allowedRoles.join(" or ")}`);
  }

  return session;
}
