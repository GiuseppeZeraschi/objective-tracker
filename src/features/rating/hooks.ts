import { useMutation, useQueryClient } from '@tanstack/react-query';
import { describeDbError, supabase } from '@/lib/supabase';
import type { Rating } from '@/lib/ratings';
import { objectiveKeys, type Objective } from '@/features/objectives/hooks';

/**
 * Sets an objective's rating with an optimistic update, rolling back on error.
 * rating_updated_at is set by a database trigger, so we refetch afterwards (FR-016).
 */
export function useSetRating(objective: Pick<Objective, 'id' | 'review_year_id'>) {
  const qc = useQueryClient();
  const detailKey = objectiveKeys.detail(objective.id);
  const listKey = objectiveKeys.list(objective.review_year_id);

  return useMutation({
    mutationFn: async (rating: Rating) => {
      const { error } = await supabase.from('objectives').update({ rating }).eq('id', objective.id);
      if (error) throw new Error(describeDbError(error));
    },
    onMutate: async (rating) => {
      await Promise.all([
        qc.cancelQueries({ queryKey: detailKey }),
        qc.cancelQueries({ queryKey: listKey }),
      ]);
      const prevDetail = qc.getQueryData<Objective | null>(detailKey);
      const prevList = qc.getQueryData<Objective[]>(listKey);
      if (prevDetail) qc.setQueryData<Objective>(detailKey, { ...prevDetail, rating });
      if (prevList)
        qc.setQueryData<Objective[]>(
          listKey,
          prevList.map((o) => (o.id === objective.id ? { ...o, rating } : o)),
        );
      return { prevDetail, prevList };
    },
    onError: (_err, _rating, ctx) => {
      if (ctx?.prevDetail !== undefined) qc.setQueryData(detailKey, ctx.prevDetail);
      if (ctx?.prevList !== undefined) qc.setQueryData(listKey, ctx.prevList);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: objectiveKeys.all }),
  });
}
