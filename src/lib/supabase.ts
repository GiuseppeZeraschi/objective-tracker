import { createClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

if (!url || !anonKey) {
  throw new Error(
    'Missing Supabase configuration. Copy .env.example to .env.local and set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
  );
}

export const supabase = createClient<Database>(url, anonKey, {
  auth: { persistSession: true, autoRefreshToken: true },
});

export const EVIDENCE_BUCKET = 'evidence';

/** Turns a Supabase/PostgREST error into a readable message, with friendly text for known constraints. */
export function describeDbError(
  error: { message?: string; code?: string } | null | undefined,
): string {
  if (!error) return 'Something went wrong.';
  const msg = error.message ?? '';
  if (msg.includes('review_years_no_overlap')) return 'This review year overlaps another one.';
  if (msg.includes('review_years_name_unique'))
    return 'You already have a review year with that name.';
  if (msg.includes('review_years_dates_check')) return 'The end date must be after the start date.';
  if (error.code === '42501') return 'You do not have permission to do that.';
  return msg || 'Something went wrong.';
}
