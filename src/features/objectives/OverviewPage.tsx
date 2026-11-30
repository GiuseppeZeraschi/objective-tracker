import { Link } from 'react-router';
import { EmptyState } from '@/components/ui/EmptyState';
import { Spinner } from '@/components/ui/Spinner';
import { formatDate } from '@/lib/dates';
import { RatingBadge } from '@/features/rating/RatingBadge';
import { YearSwitcher } from '@/features/review-years/YearSwitcher';
import { useSelectedYear } from '@/features/review-years/useSelectedYear';
import { useObjectives } from './hooks';

/** Objectives for the selected review year: title, rating, evidence count (FR-004). Laptop-first layout. */
export function OverviewPage() {
  const { year, years, setYear, isLoading: yearsLoading, error: yearsError } = useSelectedYear();
  const { data: objectives = [], isLoading, error } = useObjectives(year?.id);
  const newHref = year ? `/objectives/new?year=${year.id}` : '/objectives/new';

  if (yearsLoading) return <Spinner />;
  if (yearsError) return <p className="text-red-700">{yearsError.message}</p>;
  if (!year) return <Spinner label="Setting up your review year" />;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold">Objectives</h1>
          <YearSwitcher years={years} value={year.id} onChange={setYear} />
        </div>
        {objectives.length > 0 && (
          <Link
            to={newHref}
            className="inline-flex min-h-11 items-center rounded-md bg-accent-600 px-4 text-sm font-medium text-white hover:bg-accent-500"
          >
            Add objective
          </Link>
        )}
      </div>

      {isLoading ? (
        <Spinner label="Loading objectives" />
      ) : error ? (
        <p className="text-red-700">{error.message}</p>
      ) : objectives.length === 0 ? (
        <EmptyState
          title="Add your first objective"
          action={
            <Link
              to={newHref}
              className="inline-flex min-h-11 items-center rounded-md bg-accent-600 px-4 text-sm font-medium text-white hover:bg-accent-500"
            >
              Add objective
            </Link>
          }
        >
          Record what you are working towards in {year.name}, then add evidence as you go.
        </EmptyState>
      ) : (
        <table className="w-full overflow-hidden rounded-lg border border-gray-200 bg-white text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-600">
            <tr>
              <th scope="col" className="px-4 py-3">
                Objective
              </th>
              <th scope="col" className="px-4 py-3">
                Target date
              </th>
              <th scope="col" className="px-4 py-3">
                Progress
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                Evidence
              </th>
            </tr>
          </thead>
          <tbody>
            {objectives.map((o) => (
              <tr key={o.id} className="border-t border-gray-200 hover:bg-gray-50">
                <td className="px-4 py-3">
                  <Link
                    to={`/objectives/${o.id}`}
                    className="font-medium text-accent-600 hover:underline"
                  >
                    {o.title}
                  </Link>
                </td>
                <td className="px-4 py-3 text-gray-700">{formatDate(o.target_date) || '—'}</td>
                <td className="px-4 py-3">
                  <RatingBadge rating={o.rating} />
                </td>
                <td
                  className="px-4 py-3 text-right tabular-nums"
                  aria-label={`${o.evidence_count} evidence items`}
                >
                  {o.evidence_count}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
