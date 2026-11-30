import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { TextInput } from '@/components/ui/TextInput';
import { Spinner } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { formatDate, todayIso } from '@/lib/dates';
import { defaultYearFor } from './currentYear';
import { useCreateReviewYear, useReviewYears, useUpdateReviewYear, type ReviewYear } from './hooks';
import { ReviewYearInput, type ReviewYearValues } from './schemas';

function YearForm({
  initial,
  submitLabel,
  busy,
  onSubmit,
  onCancel,
}: {
  initial: ReviewYearValues;
  submitLabel: string;
  busy: boolean;
  onSubmit: (v: ReviewYearValues) => Promise<void>;
  onCancel?: () => void;
}) {
  const { register, handleSubmit, formState } = useForm<ReviewYearValues>({
    resolver: zodResolver(ReviewYearInput),
    defaultValues: initial,
  });
  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_1fr_1fr_auto] md:items-end"
    >
      <Field label="Name" error={formState.errors.name?.message}>
        <TextInput {...register('name')} placeholder="2026/27" />
      </Field>
      <Field label="Starts on" error={formState.errors.starts_on?.message}>
        <TextInput type="date" {...register('starts_on')} />
      </Field>
      <Field label="Ends on" error={formState.errors.ends_on?.message}>
        <TextInput type="date" {...register('ends_on')} />
      </Field>
      <div className="flex gap-2">
        <Button type="submit" busy={busy}>
          {submitLabel}
        </Button>
        {onCancel && (
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}

function nextYearSuggestion(years: ReviewYear[]): ReviewYearValues {
  const latest = years[0];
  if (!latest) return defaultYearFor(todayIso());
  // Suggest the period straight after the latest year
  const [y] = latest.ends_on.split('-').map(Number) as [number];
  return defaultYearFor(`${y}-04-01`);
}

/** Manage review years (FR-002, FR-005). */
export function YearsPage() {
  const { data: years = [], isLoading } = useReviewYears();
  const create = useCreateReviewYear();
  const update = useUpdateReviewYear();
  const toast = useToast();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  if (isLoading) return <Spinner />;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Review years</h1>
        {!adding && <Button onClick={() => setAdding(true)}>Add review year</Button>}
      </div>

      {adding && (
        <section className="rounded-lg border border-gray-200 bg-white p-4">
          <h2 className="mb-3 font-medium">New review year</h2>
          <YearForm
            initial={nextYearSuggestion(years)}
            submitLabel="Create"
            busy={create.isPending}
            onCancel={() => setAdding(false)}
            onSubmit={async (v) => {
              try {
                await create.mutateAsync(v);
                toast.success(`Review year ${v.name} created`);
                setAdding(false);
              } catch (e) {
                toast.error((e as Error).message);
              }
            }}
          />
        </section>
      )}

      <ul className="flex flex-col gap-3">
        {years.map((y) => (
          <li key={y.id} className="rounded-lg border border-gray-200 bg-white p-4">
            {editingId === y.id ? (
              <YearForm
                initial={{ name: y.name, starts_on: y.starts_on, ends_on: y.ends_on }}
                submitLabel="Save"
                busy={update.isPending}
                onCancel={() => setEditingId(null)}
                onSubmit={async (v) => {
                  try {
                    await update.mutateAsync({ id: y.id, ...v });
                    toast.success('Review year updated');
                    setEditingId(null);
                  } catch (e) {
                    toast.error((e as Error).message);
                  }
                }}
              />
            ) : (
              <div className="flex items-center justify-between gap-4">
                <div>
                  <Link
                    to={`/objectives?year=${y.id}`}
                    className="font-medium text-accent-600 hover:underline"
                  >
                    {y.name}
                  </Link>
                  <p className="text-sm text-gray-600">
                    {formatDate(y.starts_on)} – {formatDate(y.ends_on)}
                  </p>
                </div>
                <Button variant="secondary" onClick={() => setEditingId(y.id)}>
                  Edit
                </Button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
