// lib/timezone.ts
import { toZonedTime } from 'date-fns-tz';

const TIMEZONE = 'Asia/Manila'; // GMT+8

/**
 * Get current time in Philippine timezone
 */
export function getPhilippineTime(): Date {
  return toZonedTime(new Date(), TIMEZONE);
}

/**
 * Check if a new day has started in Philippine timezone
 * Compares only the date part (year, month, day), ignoring time
 */
export function isNewDay(lastResetDate: Date | null): boolean {
  if (!lastResetDate) return true;

  const now = getPhilippineTime();
  const lastReset = toZonedTime(lastResetDate, TIMEZONE);

  // Compare dates only (ignore hours, minutes, seconds)
  return (
    now.getFullYear() !== lastReset.getFullYear() ||
    now.getMonth() !== lastReset.getMonth() ||
    now.getDate() !== lastReset.getDate()
  );
}
