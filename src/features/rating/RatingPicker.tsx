import { useId } from 'react';
import { RATING_LABELS, RATING_VALUES, type Rating } from '@/lib/ratings';

interface Props {
  value: Rating;
  onChange: (rating: Rating) => void;
  disabled?: boolean;
}

/**
 * Accessible 1–4 rating: a native radio group (arrow keys move between options) plus a "Clear" button.
 * FR-014, FR-015.
 */
export function RatingPicker({ value, onChange, disabled }: Props) {
  const name = useId();
  const legendId = `${name}-legend`;
  return (
    <fieldset className="flex flex-col gap-2" disabled={disabled} aria-describedby={legendId}>
      <legend id={legendId} className="mb-1 text-sm font-medium text-gray-800">
        Progress rating
      </legend>
      <div className="flex flex-wrap items-stretch gap-2">
        {RATING_VALUES.map((r) => (
          <label
            key={r}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm has-checked:border-accent-600 has-checked:bg-blue-50 has-checked:font-medium has-focus-visible:outline-2 has-focus-visible:outline-accent-500"
          >
            <input
              type="radio"
              name={name}
              value={r}
              checked={value === r}
              onChange={() => onChange(r)}
              className="sr-only"
            />
            <span className="flex size-6 items-center justify-center rounded-full bg-gray-100 text-xs font-semibold">
              {r}
            </span>
            {RATING_LABELS[r]}
          </label>
        ))}
        <button
          type="button"
          onClick={() => onChange(null)}
          disabled={value === null || disabled}
          className="min-h-11 rounded-md px-3 text-sm text-gray-700 underline disabled:text-gray-400 disabled:no-underline"
        >
          Clear
        </button>
      </div>
    </fieldset>
  );
}
