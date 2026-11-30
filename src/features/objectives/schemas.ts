import { z } from 'zod';

/**
 * Mirrors data-model.md › objectives.title, objectives.description, objectives.target_date.
 * Form values are strings; empty optional fields are converted to null by toObjectivePayload().
 */
export const ObjectiveInput = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Enter a title')
    .max(200, 'Title must be 200 characters or fewer'),
  description: z.string().max(5000, 'Description must be 5,000 characters or fewer'),
  target_date: z.union([z.literal(''), z.iso.date('Enter a valid date')]),
});

export type ObjectiveValues = z.infer<typeof ObjectiveInput>;

export function toObjectivePayload(v: ObjectiveValues) {
  return {
    title: v.title.trim(),
    description: v.description.trim() === '' ? null : v.description,
    target_date: v.target_date === '' ? null : v.target_date,
  };
}
