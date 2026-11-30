/** Review-year selection rules — research.md R10. Dates are ISO `YYYY-MM-DD` strings. */

export interface YearRange {
  starts_on: string;
  ends_on: string;
}

/** The year whose range contains `today`; otherwise the most recently started year. */
export function pickCurrentYear<T extends YearRange>(
  years: readonly T[],
  today: string,
): T | undefined {
  const containing = years.find((y) => y.starts_on <= today && today <= y.ends_on);
  if (containing) return containing;
  return [...years].sort((a, b) => b.starts_on.localeCompare(a.starts_on))[0];
}

/** Default UK review year (1 April – 31 March) containing `today`, named e.g. "2026/27". */
export function defaultYearFor(today: string): {
  name: string;
  starts_on: string;
  ends_on: string;
} {
  const [year, month] = today.split('-').map(Number) as [number, number];
  const startYear = month >= 4 ? year : year - 1;
  const endShort = String((startYear + 1) % 100).padStart(2, '0');
  return {
    name: `${startYear}/${endShort}`,
    starts_on: `${startYear}-04-01`,
    ends_on: `${startYear + 1}-03-31`,
  };
}
