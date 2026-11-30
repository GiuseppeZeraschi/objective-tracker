import { describe, expect, it } from 'vitest';
import { defaultYearFor, pickCurrentYear } from '@/features/review-years/currentYear';

const years = [
  { id: 'a', starts_on: '2025-04-01', ends_on: '2026-03-31' },
  { id: 'b', starts_on: '2026-04-01', ends_on: '2027-03-31' },
];

describe('pickCurrentYear', () => {
  it('picks the year whose range contains today', () => {
    expect(pickCurrentYear(years, '2026-11-30')?.id).toBe('b');
    expect(pickCurrentYear(years, '2026-03-31')?.id).toBe('a');
    expect(pickCurrentYear(years, '2026-04-01')?.id).toBe('b');
  });

  it('falls back to the most recently started year when none contains today', () => {
    expect(pickCurrentYear(years, '2030-01-01')?.id).toBe('b');
    expect(pickCurrentYear(years, '2020-01-01')?.id).toBe('b');
  });

  it('returns undefined when there are no years', () => {
    expect(pickCurrentYear([], '2026-11-30')).toBeUndefined();
  });
});

describe('defaultYearFor', () => {
  it('uses the year starting this April when on or after 1 April', () => {
    expect(defaultYearFor('2026-04-01')).toEqual({
      name: '2026/27',
      starts_on: '2026-04-01',
      ends_on: '2027-03-31',
    });
    expect(defaultYearFor('2026-11-30').name).toBe('2026/27');
  });

  it('uses the year that started last April when before 1 April', () => {
    expect(defaultYearFor('2026-03-31')).toEqual({
      name: '2025/26',
      starts_on: '2025-04-01',
      ends_on: '2026-03-31',
    });
  });

  it('pads the short end year', () => {
    expect(defaultYearFor('2099-06-01').name).toBe('2099/00');
  });
});
