import { describe, expect, it } from 'vitest';
import { isEffectivelyPaused, isReminderWindow, londonParts } from '@/lib/londonTime';

describe('londonParts / isReminderWindow', () => {
  it('in winter (GMT) 14:00 UTC is 14:00 London → in window', () => {
    const t = new Date('2027-01-13T14:00:00Z'); // Wednesday
    expect(londonParts(t)).toEqual({ weekday: 3, hour: 14, date: '2027-01-13' });
    expect(isReminderWindow(t)).toBe(true);
  });

  it('in winter (GMT) 13:00 UTC is 13:00 London → outside window', () => {
    expect(isReminderWindow(new Date('2027-01-13T13:00:00Z'))).toBe(false);
  });

  it('in summer (BST) 13:00 UTC is 14:00 London → in window', () => {
    const t = new Date('2026-07-15T13:00:00Z'); // Wednesday
    expect(londonParts(t)).toMatchObject({ hour: 14, date: '2026-07-15' });
    expect(isReminderWindow(t)).toBe(true);
  });

  it('in summer (BST) 14:00 UTC is 15:00 London → outside window', () => {
    expect(isReminderWindow(new Date('2026-07-15T14:00:00Z'))).toBe(false);
  });

  it('never fires on Saturday or Sunday', () => {
    expect(isReminderWindow(new Date('2026-12-05T14:00:00Z'))).toBe(false); // Saturday
    expect(isReminderWindow(new Date('2026-12-06T14:00:00Z'))).toBe(false); // Sunday
  });

  it('uses the London date around midnight', () => {
    // 23:30 UTC on 30 June is 00:30 BST on 1 July
    expect(londonParts(new Date('2026-06-30T23:30:00Z')).date).toBe('2026-07-01');
  });
});

describe('isEffectivelyPaused', () => {
  it('treats a missing settings row as not paused', () => {
    expect(isEffectivelyPaused(null, '2026-12-01')).toBe(false);
    expect(isEffectivelyPaused(undefined, '2026-12-01')).toBe(false);
  });

  it('is not paused when paused = false', () => {
    expect(isEffectivelyPaused({ paused: false, paused_until: null }, '2026-12-01')).toBe(false);
  });

  it('is paused indefinitely without a resume date', () => {
    expect(isEffectivelyPaused({ paused: true, paused_until: null }, '2030-01-01')).toBe(true);
  });

  it('is paused up to and including paused_until, and resumes the day after', () => {
    const s = { paused: true, paused_until: '2026-12-05' };
    expect(isEffectivelyPaused(s, '2026-12-04')).toBe(true);
    expect(isEffectivelyPaused(s, '2026-12-05')).toBe(true);
    expect(isEffectivelyPaused(s, '2026-12-06')).toBe(false);
  });
});
