import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useAuth } from '@/app/AuthProvider';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Spinner } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { formatDate, formatDateTime, formatRelative } from '@/lib/dates';
import { toRating } from '@/lib/ratings';
import { AddEvidence } from '@/features/evidence/AddEvidence';
import { EvidenceList } from '@/features/evidence/EvidenceList';
import { RatingPicker } from '@/features/rating/RatingPicker';
import { useSetRating } from '@/features/rating/hooks';
import { useDeleteObjective, useObjective, type Objective } from './hooks';

function RatingSection({ objective }: { objective: Objective }) {
  const setRating = useSetRating(objective);
  const toast = useToast();
  return (
    <section className="flex flex-col gap-2 rounded-lg border border-gray-200 bg-white p-4">
      <RatingPicker
        value={toRating(objective.rating)}
        disabled={setRating.isPending}
        onChange={(r) => setRating.mutate(r, { onError: (e) => toast.error(e.message) })}
      />
      <p className="text-xs text-gray-600">
        {objective.rating_updated_at ? (
          <>
            Rating updated{' '}
            <time
              dateTime={objective.rating_updated_at}
              title={formatDateTime(objective.rating_updated_at)}
            >
              {formatRelative(objective.rating_updated_at)}
            </time>
          </>
        ) : (
          'Not yet rated'
        )}
      </p>
    </section>
  );
}

/** Objective detail: rating, evidence and edit/delete (FR-003, FR-006 – FR-016). */
export function ObjectiveDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data: objective, isLoading, error } = useObjective(id);
  const remove = useDeleteObjective();
  const navigate = useNavigate();
  const toast = useToast();
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (isLoading) return <Spinner />;
  if (error) return <p className="text-red-700">{error.message}</p>;
  if (!objective) {
    return (
      <p>
        Objective not found.{' '}
        <Link to="/objectives" className="text-accent-600 underline">
          Back to objectives
        </Link>
      </p>
    );
  }

  const backHref = `/objectives?year=${objective.review_year_id}`;
  const count = objective.evidence_count;

  return (
    <div className="flex flex-col gap-6">
      <Link to={backHref} className="text-sm text-accent-600 hover:underline">
        ← All objectives
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex max-w-3xl flex-col gap-2">
          <h1 className="text-2xl font-semibold">{objective.title}</h1>
          {objective.target_date && (
            <p className="text-sm text-gray-700">
              Target date: {formatDate(objective.target_date)}
            </p>
          )}
          {objective.description && (
            <p className="whitespace-pre-wrap text-gray-800">{objective.description}</p>
          )}
        </div>
        <div className="flex gap-2">
          <Link
            to={`/objectives/${objective.id}/edit`}
            className="inline-flex min-h-11 items-center rounded-md border border-gray-300 bg-white px-4 text-sm font-medium hover:bg-gray-100"
          >
            Edit
          </Link>
          <Button variant="danger" onClick={() => setConfirmDelete(true)}>
            Delete
          </Button>
        </div>
      </header>

      <RatingSection objective={objective} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <AddEvidence objectiveId={objective.id} />
        <section aria-labelledby="evidence-heading" className="flex flex-col gap-3">
          <h2 id="evidence-heading" className="text-lg font-semibold">
            Evidence <span className="text-gray-500">({count})</span>
          </h2>
          <EvidenceList objectiveId={objective.id} />
        </section>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this objective?"
        confirmLabel="Delete objective"
        destructive
        busy={remove.isPending}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          try {
            await remove.mutateAsync({ id: objective.id, userId: user!.id });
            toast.success('Objective deleted');
            navigate(backHref);
          } catch (e) {
            toast.error((e as Error).message);
            setConfirmDelete(false);
          }
        }}
      >
        “{objective.title}” will be permanently deleted.
        {count > 0 && (
          <strong className="mt-2 block">
            {count} evidence {count === 1 ? 'item' : 'items'} will also be deleted.
          </strong>
        )}
      </ConfirmDialog>
    </div>
  );
}
