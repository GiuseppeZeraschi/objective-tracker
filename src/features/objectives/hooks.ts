import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { describeDbError, EVIDENCE_BUCKET, supabase } from '@/lib/supabase';
import type { TablesUpdate } from '@/lib/database.types';
import type { ObjectiveOverviewRow } from '@/lib/db';

/** An objective as returned by the objective_overview view (includes evidence_count). */
export type Objective = ObjectiveOverviewRow;

export const objectiveKeys = {
  all: ['objectives'] as const,
  list: (yearId: string) => ['objectives', 'list', yearId] as const,
  detail: (id: string) => ['objectives', 'detail', id] as const,
};

/** Objectives for a review year in overview order (FR-004). */
export function useObjectives(yearId: string | undefined) {
  return useQuery({
    queryKey: objectiveKeys.list(yearId ?? ''),
    enabled: !!yearId,
    queryFn: async (): Promise<Objective[]> => {
      const { data, error } = await supabase
        .from('objective_overview')
        .select('*')
        .eq('review_year_id', yearId!)
        .order('position', { ascending: true })
        .order('created_at', { ascending: true });
      if (error) throw new Error(describeDbError(error));
      return data as Objective[]; // view columns are NOT NULL in practice (src/lib/db.ts)
    },
  });
}

export function useObjective(id: string | undefined) {
  return useQuery({
    queryKey: objectiveKeys.detail(id ?? ''),
    enabled: !!id,
    queryFn: async (): Promise<Objective | null> => {
      const { data, error } = await supabase
        .from('objective_overview')
        .select('*')
        .eq('id', id!)
        .maybeSingle();
      if (error) throw new Error(describeDbError(error));
      return data as Objective | null;
    },
  });
}

export interface NewObjective {
  review_year_id: string;
  title: string;
  description: string | null;
  target_date: string | null;
}

/** Appends at the end of the year's list — data-model.md › objectives.position. */
export function useCreateObjective() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: NewObjective) => {
      const { data: last, error: posError } = await supabase
        .from('objectives')
        .select('position')
        .eq('review_year_id', input.review_year_id)
        .order('position', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (posError) throw new Error(describeDbError(posError));
      const position = (last?.position ?? -1) + 1;
      const { data, error } = await supabase
        .from('objectives')
        .insert({ ...input, position })
        .select()
        .single();
      if (error) throw new Error(describeDbError(error));
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: objectiveKeys.all }),
  });
}

export function useUpdateObjective() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...patch }: TablesUpdate<'objectives'> & { id: string }) => {
      const { data, error } = await supabase
        .from('objectives')
        .update(patch)
        .eq('id', id)
        .select()
        .single();
      if (error) throw new Error(describeDbError(error));
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: objectiveKeys.all }),
  });
}

/**
 * Deletes an objective. Its evidence rows cascade in the database; image files are removed from
 * Storage first by listing everything under `{user_id}/{objective_id}/` (data-model.md › objectives "Delete").
 */
export function useDeleteObjective() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, userId }: { id: string; userId: string }) => {
      const prefix = `${userId}/${id}`;
      const bucket = supabase.storage.from(EVIDENCE_BUCKET);
      const { data: files, error: listError } = await bucket.list(prefix, { limit: 1000 });
      if (listError) throw new Error(listError.message);
      if (files && files.length > 0) {
        const { error: removeError } = await bucket.remove(files.map((f) => `${prefix}/${f.name}`));
        if (removeError) throw new Error(removeError.message);
      }
      const { error } = await supabase.from('objectives').delete().eq('id', id);
      if (error) throw new Error(describeDbError(error));
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: objectiveKeys.all });
      qc.invalidateQueries({ queryKey: ['evidence'] });
    },
  });
}
