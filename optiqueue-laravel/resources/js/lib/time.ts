export function formatManilaDateTime(date: Date): string {
    try {
        return new Intl.DateTimeFormat('en-PH', {
            timeZone: 'Asia/Manila',
            year: 'numeric',
            month: 'short',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
        }).format(date);
    } catch {
        return date.toLocaleString();
    }
}

export function formatManilaDate(
    date: Date,
    options?: Intl.DateTimeFormatOptions,
): string {
    try {
        return new Intl.DateTimeFormat('en-PH', {
            timeZone: 'Asia/Manila',
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            ...options,
        }).format(date);
    } catch {
        return date.toLocaleDateString();
    }
}

export function formatManilaTime(date: Date): string {
    try {
        return new Intl.DateTimeFormat('en-PH', {
            timeZone: 'Asia/Manila',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
        }).format(date);
    } catch {
        return date.toLocaleTimeString();
    }
}

export function formatManilaLongDate(date: Date): string {
    try {
        return new Intl.DateTimeFormat('en-PH', {
            timeZone: 'Asia/Manila',
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        }).format(date);
    } catch {
        return date.toLocaleDateString();
    }
}

/**
 * Calculate time remaining until next Manila midnight
 * Returns object with hours, minutes, seconds until credit reset
 */
export function getTimeUntilManilaMidnight() {
    const now = new Date();

    // Get current Manila date
    const formatter = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Manila',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    });

    const parts = formatter.formatToParts(now);
    const year = parts.find((p) => p.type === 'year')?.value;
    const month = parts.find((p) => p.type === 'month')?.value;
    const day = parts.find((p) => p.type === 'day')?.value;

    // Create Manila midnight (00:00:00 next day)
    const midnightManila = new Date(
        `${year}-${month}-${day}T23:59:59.999+08:00`,
    );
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
