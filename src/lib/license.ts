// src/lib/license.ts
import { prisma } from "@/lib/prisma";
import crypto from "crypto";

const SECRET_KEY = process.env.LICENSE_SECRET || "OPTIQUEUE_DEV_SECRET_KEY";

/**
 * Validates a license key.
 * Format: "OQ-" + Base64(HMAC_SHA256(ClientName + ExpiryDate))
 */
export async function validateLicense(key: string): Promise<boolean> {
  // 1. Check if key exists in DB and is active
  const license = await prisma.license.findUnique({
    where: { key },
  });

  if (!license) return false;
  if (!license.isActive) return false;
  
  // 2. Check expiration
  if (license.expiresAt && new Date() > license.expiresAt) {
    return false;
  }

  return true;
}

export async function createLicense(clientName: string, daysValid: number = 365) {
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + daysValid);

  // Generate a simple hash as the key
  const payload = `${clientName}-${expiresAt.toISOString()}`;
  const hash = crypto.createHmac("sha256", SECRET_KEY).update(payload).digest("hex").substring(0, 16).toUpperCase();
  const key = `OQ-${hash}`;

  return await prisma.license.create({
    data: {
      key,
      clientName,
      expiresAt,
      isActive: true,
    },
  });
}
