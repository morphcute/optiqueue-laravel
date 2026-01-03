// ============================================
// FILE: src/lib/auth.ts
// ============================================
import { auth } from "@/auth";
import type { AuthUser } from "@prisma/client";

/**
 * Get the currently authenticated user
 * Works with NextAuth.js sessions
 * @returns AuthUser object or null if not authenticated
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    const session = await auth();
    
    if (!session?.user?.email) {
      return null;
    }

    const { prisma } = await import("@/lib/prisma");
    
    // Use AuthUser model (not User)
    const user = await prisma.authUser.findUnique({
      where: { email: session.user.email },
    });

    return user;
  } catch (error) {
    console.error("Error getting current user:", error);
    return null;
  }
}

/**
 * Get the current NextAuth session with user data
 * @returns Session object with user or null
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
 * @returns boolean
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
 * Get user ID from session
 * @returns User ID or null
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
 * Check if user has a specific role
 * @param allowedRoles - Array of allowed roles
 * @returns boolean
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
 * Require authentication - throws error if not authenticated
 * Useful for API routes and server actions
 */
export async function requireAuth() {
  const session = await auth();
  
  if (!session?.user) {
    throw new Error("Unauthorized - Authentication required");
  }
  
  return session;
}

/**
 * Require specific role - throws error if user doesn't have role
 * @param allowedRoles - Array of allowed roles
 */
export async function requireRole(allowedRoles: string[]) {
  const session = await requireAuth();
  
  if (!session.user.role || !allowedRoles.includes(session.user.role)) {
    throw new Error(`Unauthorized - Required role: ${allowedRoles.join(" or ")}`);
  }
  
  return session;
}
