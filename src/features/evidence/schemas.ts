import { z } from 'zod';
import { ACCEPTED_IMAGE_TYPES, MAX_IMAGE_BYTES, isAcceptedImage } from '@/lib/images';

const title = z
  .string()
  .trim()
  .min(1, 'Enter a title')
  .max(200, 'Title must be 200 characters or fewer');
const description = z.string().max(5000, 'Description must be 5,000 characters or fewer');

/** data-model.md › evidence_items.url, evidence_items.title, evidence_items.description */
export const LinkEvidenceInput = z.object({
  url: z.string().trim().min(1, 'Paste a link'),
  title,
  description,
});
export type LinkEvidenceValues = z.infer<typeof LinkEvidenceInput>;

/** data-model.md › evidence_items.note_body, evidence_items.title, evidence_items.description */
export const NoteEvidenceInput = z.object({
  title,
  note_body: z
    .string()
    .trim()
    .min(1, 'Write a note')
    .max(10000, 'Note must be 10,000 characters or fewer'),
});
export type NoteEvidenceValues = z.infer<typeof NoteEvidenceInput>;

/**
 * data-model.md › Validation › ImageEvidenceInput. The 10 MB limit applies to the original file,
 * before HEIC conversion and compression (FR-010).
 */
export const ImageEvidenceInput = z.object({
  file: z
    .instanceof(File, { message: 'Choose, drop or paste an image' })
    .refine(isAcceptedImage, `Unsupported file type. Use ${ACCEPTED_IMAGE_TYPES.label}.`)
    .refine((f) => f.size <= MAX_IMAGE_BYTES, 'Image is larger than 10 MB.'),
  title,
  description,
});

/** Shared edit form for any evidence item. */
export const EvidenceEditInput = z.object({ title, description });
export type EvidenceEditValues = z.infer<typeof EvidenceEditInput>;

export function emptyToNull(v: string): string | null {
  return v.trim() === '' ? null : v;
}
