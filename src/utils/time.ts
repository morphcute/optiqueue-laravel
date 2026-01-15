// ============================================
// FILE 1: utils/time.ts (UPDATED - Add these functions)
// ============================================

export function formatManilaTime(date: Date) {
  return date.toLocaleTimeString("en-US", {
    timeZone: "Asia/Manila",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatManilaDateTime(date: Date) {
  return date.toLocaleString("en-US", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

/**
 * Get the start and end bounds of the current day in Manila timezone
 * Returns Date objects in UTC that represent Manila midnight to 11:59:59.999 PM
 * These can be used directly in Prisma queries
 * 
 * @returns Object with startOfDay, endOfDay (as Date objects in UTC)
 */
export function getManilaDayBounds() {
  const now = new Date();
  
  // Get current date components in Manila timezone
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  const parts = formatter.formatToParts(now);
  const year = parts.find(p => p.type === 'year')?.value;
  const month = parts.find(p => p.type === 'month')?.value;
  const day = parts.find(p => p.type === 'day')?.value;

  // Create dates with Manila timezone offset (+08:00)
  // These are automatically stored as UTC internally by JavaScript
  const startOfDay = new Date(`${year}-${month}-${day}T00:00:00.000+08:00`);
  const endOfDay = new Date(`${year}-${month}-${day}T23:59:59.999+08:00`);

  return {
    startOfDay,
    endOfDay,
    manilaDateString: `${year}-${month}-${day}`,
  };
}

/**
 * DEPRECATED: Use getManilaDayBounds() instead
 * This function uses server timezone which may not match Manila time
 */
export function getTodayBounds() {
  console.warn('getTodayBounds() is deprecated. Use getManilaDayBounds() instead.');
  return getManilaDayBounds();
}

/**
 * Get current Manila date as YYYY-MM-DD string
 */
export function getManilaDateString() {
  return new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Manila",
  });
}

/**
 * Get current Manila time as formatted string
 */
export function getManilaTimeString() {
  return new Date().toLocaleString("en-PH", {
    timeZone: "Asia/Manila",
  });
}

/**
 * Debug helper to log date bounds (useful for troubleshooting)
 */
export function debugManilaDayBounds() {
  const { startOfDay, endOfDay, manilaDateString } = getManilaDayBounds();
  
  console.log('=== Manila Day Bounds Debug ===');
  console.log('Manila Date:', manilaDateString);
  console.log('Start (UTC):', startOfDay.toISOString());
  console.log('End (UTC):', endOfDay.toISOString());
  console.log('Start (Manila):', formatManilaDateTime(startOfDay));
  console.log('End (Manila):', formatManilaDateTime(endOfDay));
  console.log('===============================');
  
  return { startOfDay, endOfDay, manilaDateString };
}

// ============================================
// ADD THESE NEW FUNCTIONS TO utils/time.ts
// ============================================

/**
 * Calculate time remaining until next Manila midnight
 * Returns object with hours, minutes, seconds until credit reset
 */
export function getTimeUntilManilaMidnight() {
  const now = new Date();
  
  // Get current Manila date
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  const parts = formatter.formatToParts(now);
  const year = parts.find(p => p.type === 'year')?.value;
  const month = parts.find(p => p.type === 'month')?.value;
  const day = parts.find(p => p.type === 'day')?.value;

  // Create Manila midnight (00:00:00 next day)
  const midnightManila = new Date(`${year}-${month}-${day}T23:59:59.999+08:00`);
  midnightManila.setMilliseconds(midnightManila.getMilliseconds() + 1);

  // Calculate difference
  const diff = midnightManila.getTime() - now.getTime();

  if (diff <= 0) {
    return { hours: 0, minutes: 0, seconds: 0, totalMs: 0 };
  }

  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((diff % (1000 * 60)) / 1000);

  return { hours, minutes, seconds, totalMs: diff };
}

/**
 * Format time remaining as string
 * Example: "7h 51m" or "23h 45m"
 */
export function formatTimeUntilMidnight() {
  const { hours, minutes } = getTimeUntilManilaMidnight();
  return `${hours}h ${minutes}m`;
}