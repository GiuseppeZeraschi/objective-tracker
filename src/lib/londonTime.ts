// KEEP IN SYNC: this file is copied verbatim to src/lib/londonTime.ts (client) — T052.
// Reminder timing rules: specs/001-objective-tracker/research.md R4 and data-model.md › reminder_settings.

export interface LondonParts {
  /** ISO weekday: 1 = Monday … 7 = Sunday */
  weekday: number;
  /** 0–23 in Europe/London local time (GMT or BST) */
  hour: number;
  /** London local date, YYYY-MM-DD */
  date: string;
}

const WEEKDAYS: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };

const formatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/London',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  hourCycle: 'h23',
  weekday: 'short',
});

export function londonParts(now: Date): LondonParts {
  const parts: Record<string, string> = {};
  for (const p of formatter.formatToParts(now)) parts[p.type] = p.value;
  return {
    weekday: WEEKDAYS[parts.weekday ?? ''] ?? 0,
    hour: Number(parts.hour),
    date: `${parts.year}-${parts.month}-${parts.day}`,
  };
}

/** True on Monday–Friday during the 14:00 hour in London (FR-018, FR-019). */
export function isReminderWindow(now: Date): boolean {
  const { weekday, hour } = londonParts(now);
  return weekday >= 1 && weekday <= 5 && hour === 14;
}

export interface PauseSettings {
  paused: boolean;
  paused_until: string | null;
}

/**
 * Paused when `paused` is set and either there is no resume date or the London date is on or before it.
 * A user with no settings row is not paused.
 */
export function isEffectivelyPaused(
  settings: PauseSettings | null | undefined,
  londonDate: string,
): boolean {
  if (!settings || !settings.paused) return false;
  return settings.paused_until === null || londonDate <= settings.paused_until;
}
