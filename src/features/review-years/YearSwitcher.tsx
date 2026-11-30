import { useId } from 'react';
import { formatDate } from '@/lib/dates';
import type { ReviewYear } from './hooks';

interface Props {
  years: ReviewYear[];
  value: string | undefined;
  onChange: (id: string) => void;
}

export function YearSwitcher({ years, value, onChange }: Props) {
  const id = useId();
  const selected = years.find((y) => y.id === value);
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="text-sm font-medium text-gray-700">
        Review year
      </label>
      <select
        id={id}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-11 rounded-md border border-gray-300 bg-white px-3 text-sm"
      >
        {years.map((y) => (
          <option key={y.id} value={y.id}>
            {y.name}
          </option>
        ))}
      </select>
      {selected && (
        <span className="text-xs text-gray-600">
          {formatDate(selected.starts_on)} – {formatDate(selected.ends_on)}
        </span>
      )}
    </div>
  );
}
