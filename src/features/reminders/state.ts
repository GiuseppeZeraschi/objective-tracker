import { isEffectivelyPaused, type PauseSettings } from '@/lib/londonTime';

/** data-model.md › reminder_settings "Effective state", plus "unsupported" for browsers without push. */
export type ReminderState = 'unsupported' | 'blocked' | 'off' | 'paused' | 'active';

export interface ReminderStateInput {
  supported: boolean;
  permission: NotificationPermission | 'unknown';
  hasSubscription: boolean;
  settings: PauseSettings | null | undefined;
  londonDate: string;
}

export function deriveReminderState(i: ReminderStateInput): ReminderState {
  if (!i.supported) return 'unsupported';
  if (i.permission === 'denied') return 'blocked';
  if (!i.hasSubscription) return 'off';
  if (isEffectivelyPaused(i.settings, i.londonDate)) return 'paused';
  return 'active';
}

/** A short device description for the Settings device list, e.g. "Android – Chrome". */
export function deviceLabelFrom(userAgent: string): string {
  const os = /Android/i.test(userAgent)
    ? 'Android'
    : /iPhone|iPad/i.test(userAgent)
      ? 'iOS'
      : /Mac OS X/i.test(userAgent)
        ? 'Mac'
        : /Windows/i.test(userAgent)
          ? 'Windows'
          : /Linux/i.test(userAgent)
            ? 'Linux'
            : 'Device';
  const browser = /Edg\//.test(userAgent)
    ? 'Edge'
    : /Firefox\//.test(userAgent)
      ? 'Firefox'
      : /Chrome\//.test(userAgent)
        ? 'Chrome'
        : /Safari\//.test(userAgent)
          ? 'Safari'
          : 'Browser';
  return `${os} – ${browser}`;
}
