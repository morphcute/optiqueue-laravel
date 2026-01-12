// lib/timezone.ts

const TIMEZONE = 'Asia/Manila'; // GMT+8

/**
 * Get current time as a Date object (always stored as UTC internally)
 * JavaScript Date objects are ALWAYS in UTC internally
 * Use formatting functions to display in Manila time
 */
export function getPhilippineTime(): Date {
  // Just return current time - Date objects are always UTC internally
  // The database will store this correctly
  return new Date();
}

/**
 * Format a date to Philippine timezone string
 */
export function formatPhilippineTime(date: Date): string {
  return date.toLocaleString('en-US', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });
}

/**
 * Check if a new day has started in Philippine timezone
 */
export function isNewDay(lastResetDate: Date | null): boolean {
  if (!lastResetDate) return true;

  const now = new Date();
  
  // Get date components in Manila timezone
  const nowParts = new Intl.DateTimeFormat('en-US', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  
  const lastParts = new Intl.DateTimeFormat('en-US', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(lastResetDate);

  const nowDate = nowParts.reduce((acc, part) => {
    if (part.type !== 'literal') acc[part.type] = part.value;
    return acc;
  }, {} as any);

  const lastDate = lastParts.reduce((acc, part) => {
    if (part.type !== 'literal') acc[part.type] = part.value;
    return acc;
  }, {} as any);

  return (
    nowDate.year !== lastDate.year ||
    nowDate.month !== lastDate.month ||
    nowDate.day !== lastDate.day
  );
}


// lib/day-range.ts

/**
 * Gets the start and end of today in Philippine timezone (UTC+8)
 * Returns Date objects that represent midnight-to-midnight Manila time
 * 
 * These Date objects can be used directly in Prisma queries with gte/lte
 * 
 * Example:
 * - If it's Jan 13, 2025 10:00 AM in Manila
 * - Returns: 
 *   start = Jan 13, 2025 00:00:00 Manila (stored as Jan 12, 2025 16:00:00 UTC)
 *   end   = Jan 13, 2025 23:59:59.999 Manila (stored as Jan 13, 2025 15:59:59.999 UTC)
 */
export function getTodayPhilippineRange(): { start: Date; end: Date } {
  const now = new Date();
  
  // Get current date in Manila timezone as YYYY-MM-DD
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  const manilaDateStr = formatter.format(now); // e.g., "2025-01-13"
  
  // Create Date objects with explicit Manila timezone offset (+08:00)
  // JavaScript will automatically convert these to UTC internally
  const start = new Date(`${manilaDateStr}T00:00:00.000+08:00`);
  const end = new Date(`${manilaDateStr}T23:59:59.999+08:00`);

  // Debug logging
  if (process.env.NODE_ENV === 'development') {
    console.log('=== Philippine Day Range ===');
    console.log('Current time (UTC):', now.toISOString());
    console.log('Manila date:', manilaDateStr);
    console.log('Start (UTC):', start.toISOString());
    console.log('Start (Manila):', start.toLocaleString('en-US', { timeZone: 'Asia/Manila' }));
    console.log('End (UTC):', end.toISOString());
    console.log('End (Manila):', end.toLocaleString('en-US', { timeZone: 'Asia/Manila' }));
    console.log('===========================');
  }

  return { start, end };
}

/**
 * Get Manila date as YYYY-MM-DD string
 */
export function getManilaDateString(): string {
  return new Date().toLocaleDateString('en-CA', {
    timeZone: 'Asia/Manila',
  });
}

/**
 * Helper to format any date to Manila time
 */
export function formatManilaDateTime(date: Date): string {
  return date.toLocaleString('en-US', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}