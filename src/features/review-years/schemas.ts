import { z } from 'zod';

/** Mirrors data-model.md › review_years.name, review_years.starts_on, review_years.ends_on. */
export const ReviewYearInput = z
  .object({
    name: z.string().trim().min(1, 'Enter a name').max(40, 'Name must be 40 characters or fewer'),
    starts_on: z.iso.date('Enter a start date'),
    ends_on: z.iso.date('Enter an end date'),
  })
  .refine((v) => v.ends_on > v.starts_on, {
    path: ['ends_on'],
    message: 'The end date must be after the start date',
  });

export type ReviewYearValues = z.infer<typeof ReviewYearInput>;
