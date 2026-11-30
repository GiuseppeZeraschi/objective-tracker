import { useCallback } from 'react';
import { useSearchParams } from 'react-router';
import { todayIso } from '@/lib/dates';
import { pickCurrentYear } from './currentYear';
import { useReviewYears } from './hooks';

/** The review year chosen with `?year=<id>`, falling back to the current year (FR-002). */
export function useSelectedYear() {
  const [params, setParams] = useSearchParams();
  const { data: years = [], isLoading, error } = useReviewYears();
  const requested = params.get('year');
  const year = years.find((y) => y.id === requested) ?? pickCurrentYear(years, todayIso());

  const setYear = useCallback(
    (id: string) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set('year', id);
          return next;
        },
        { replace: true },
      ),
    [setParams],
  );

  return { year, years, setYear, isLoading, error };
}
