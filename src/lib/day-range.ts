// lib/day-range.ts

/**
 * Gets the start and end of today in Philippine timezone (UTC+8)
 * Returns Date objects in UTC that represent midnight-to-midnight Manila time
 * 
 * Example:
 * - If it's 2025-01-13 10:00 AM in Manila
 * - Returns: 2025-01-13 00:00:00 Manila = 2025-01-12 16:00:00 UTC (start)
 *           2025-01-13 23:59:59 Manila = 2025-01-13 15:59:59 UTC (end)
 */
export function getTodayPhilippineRange(): { start: Date; end: Date } {
  // Get current date/time in Manila timezone
  const now = new Date();
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  
  const parts = formatter.formatToParts(now);
  const year = parseInt(parts.find((p) => p.type === "year")!.value);
  const month = parseInt(parts.find((p) => p.type === "month")!.value) - 1; // 0-indexed
  const day = parseInt(parts.find((p) => p.type === "day")!.value);

  // Create midnight Manila time (00:00:00) as UTC
  // Manila is UTC+8, so midnight Manila = 16:00 previous day UTC
  const startManila = new Date(Date.UTC(year, month, day, 0, 0, 0, 0));
  const start = new Date(startManila.getTime() - 8 * 60 * 60 * 1000);

  // End of day is 23:59:59.999 Manila time
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000 - 1);

  // Debug logging (remove in production if needed)
  if (process.env.NODE_ENV === "development") {
    console.log("[Day Range] Current time:", now.toISOString());
    console.log("[Day Range] Manila date:", `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`);
    console.log("[Day Range] Start (UTC):", start.toISOString());
    console.log("[Day Range] Start (Manila):", start.toLocaleString("en-US", { timeZone: "Asia/Manila" }));
    console.log("[Day Range] End (UTC):", end.toISOString());
    console.log("[Day Range] End (Manila):", end.toLocaleString("en-US", { timeZone: "Asia/Manila" }));
  }

  return { start, end };
}

/**
 * Alternative implementation if you prefer using your existing timezone helper
 * Make sure getPhilippineTime() returns a Date object
 */
export function getTodayPhilippineRangeAlt(): { start: Date; end: Date } {
  // Get current time in Manila as a Date object
  const now = new Date();
  const manilaDateString = now.toLocaleString("en-US", { 
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  });

  // Parse the Manila date string back to Date
  const manilaDate = new Date(manilaDateString);
  
  // Create start of day (midnight) in Manila
  const startManila = new Date(manilaDate);
  startManila.setHours(0, 0, 0, 0);
  
  // Create end of day (23:59:59.999) in Manila
  const endManila = new Date(manilaDate);
  endManila.setHours(23, 59, 59, 999);
  
  // Convert to UTC by subtracting 8 hours (Manila offset)
  const start = new Date(startManila.getTime() - 8 * 60 * 60 * 1000);
  const end = new Date(endManila.getTime() - 8 * 60 * 60 * 1000);

  return { start, end };
}