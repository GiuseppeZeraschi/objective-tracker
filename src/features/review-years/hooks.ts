import { useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { describeDbError, supabase } from '@/lib/supabase';
import type { Tables, TablesInsert, TablesUpdate } from '@/lib/database.types';
import { todayIso } from '@/lib/dates';
import { defaultYearFor } from './currentYear';
import { useAuth } from '@/app/AuthProvider';

export type ReviewYear = Tables<'review_years'>;

export const reviewYearKeys = { all: ['review_years'] as const };

export function useReviewYears() {
  const { user } = useAuth();
  return useQuery({
    queryKey: reviewYearKeys.all,
    enabled: !!user,
    queryFn: async (): Promise<ReviewYear[]> => {
      const { data, error } = await supabase
        .from('review_years')
        .select('*')
        .order('starts_on', { ascending: false });
      if (error) throw new Error(describeDbError(error));
      return data;
    },
  });
}

export function useCreateReviewYear() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: TablesInsert<'review_years'>) => {
      const { data, error } = await supabase.from('review_years').insert(input).select().single();
      if (error) throw new Error(describeDbError(error));
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: reviewYearKeys.all }),
  });
}

export function useUpdateReviewYear() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...patch }: TablesUpdate<'review_years'> & { id: string }) => {
      const { data, error } = await supabase
        .from('review_years')
        .update(patch)
        .eq('id', id)
        .select()
        .single();
      if (error) throw new Error(describeDbError(error));
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: reviewYearKeys.all }),
  });
}

/** On first sign-in, create the default review year (research.md R10). Runs once per session. */
export function useEnsureDefaultYear() {
  const { data, isSuccess } = useReviewYears();
  const create = useCreateReviewYear();
  const attempted = useRef(false);

  useEffect(() => {
    if (!isSuccess || attempted.current || data.length > 0) return;
    attempted.current = true;
    create.mutate(defaultYearFor(todayIso()));
  }, [isSuccess, data, create]);
}
