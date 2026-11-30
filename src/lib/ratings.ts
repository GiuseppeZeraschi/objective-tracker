import { z } from 'zod';

/** Progress rating — data-model.md › objectives.rating (null = not yet rated). */
export type Rating = null | 1 | 2 | 3 | 4;

export const RATING_VALUES = [1, 2, 3, 4] as const;

export const RATING_LABELS: Record<1 | 2 | 3 | 4, string> = {
  1: 'Not started',
  2: 'In progress',
  3: 'Achieved',
  4: 'Exceeded',
};

export const UNRATED_LABEL = 'Not yet rated';

export const RatingInput = z.union([
  z.null(),
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
]);

export function toRating(value: number | null | undefined): Rating {
  const parsed = RatingInput.safeParse(value ?? null);
  return parsed.success ? parsed.data : null;
}

export function ratingLabel(rating: Rating): string {
  return rating === null ? UNRATED_LABEL : `${rating} – ${RATING_LABELS[rating]}`;
}
