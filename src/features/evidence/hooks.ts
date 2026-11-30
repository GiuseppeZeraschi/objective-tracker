import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { describeDbError, EVIDENCE_BUCKET, supabase } from '@/lib/supabase';
import type { EvidenceRow } from '@/lib/db';
import { classifyLink } from '@/lib/classifyLink';
import { extensionForType, type ProcessedImage } from '@/lib/images';
import { objectiveKeys } from '@/features/objectives/hooks';

export type EvidenceItem = EvidenceRow;

export const evidenceKeys = {
  all: ['evidence'] as const,
  list: (objectiveId: string) => ['evidence', objectiveId] as const,
  signedUrl: (path: string) => ['evidence', 'signed-url', path] as const,
};

function useInvalidate(objectiveId: string) {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: evidenceKeys.list(objectiveId) }),
      qc.invalidateQueries({ queryKey: objectiveKeys.all }), // evidence counts
    ]);
}

/** Evidence for an objective, newest first (US2 scenario 6). */
export function useEvidence(objectiveId: string | undefined) {
  return useQuery({
    queryKey: evidenceKeys.list(objectiveId ?? ''),
    enabled: !!objectiveId,
    queryFn: async (): Promise<EvidenceItem[]> => {
      const { data, error } = await supabase
        .from('evidence_items')
        .select('*')
        .eq('objective_id', objectiveId!)
        .order('created_at', { ascending: false });
      if (error) throw new Error(describeDbError(error));
      return data as EvidenceItem[]; // kind is limited by a CHECK constraint
    },
  });
}

/** Duplicate-link check before insert (edge case: allowed after confirmation). */
export async function findDuplicateLink(objectiveId: string, url: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('evidence_items')
    .select('id')
    .eq('objective_id', objectiveId)
    .eq('url', url)
    .limit(1);
  if (error) throw new Error(describeDbError(error));
  return data.length > 0;
}

export function useAddLinkEvidence(objectiveId: string) {
  const invalidate = useInvalidate(objectiveId);
  return useMutation({
    mutationFn: async (input: { url: string; title: string; description: string | null }) => {
      const link = classifyLink(input.url);
      if (!link.ok)
        throw new Error(
          link.error === 'unsupported-scheme'
            ? 'Only http and https links are supported.'
            : 'That is not a valid link.',
        );
      const { error } = await supabase.from('evidence_items').insert({
        objective_id: objectiveId,
        kind: link.kind,
        url: link.url,
        title: input.title.trim(),
        description: input.description,
      });
      if (error) throw new Error(describeDbError(error));
    },
    onSuccess: invalidate,
  });
}

export function useAddNoteEvidence(objectiveId: string) {
  const invalidate = useInvalidate(objectiveId);
  return useMutation({
    mutationFn: async (input: { title: string; note_body: string }) => {
      const { error } = await supabase.from('evidence_items').insert({
        objective_id: objectiveId,
        kind: 'note',
        title: input.title.trim(),
        note_body: input.note_body,
      });
      if (error) throw new Error(describeDbError(error));
    },
    onSuccess: invalidate,
  });
}

/**
 * Uploads the processed image and thumbnail to `{user_id}/{objective_id}/{evidence_id}.{ext}` and
 * `.thumb.webp`, then inserts the row. If the insert fails the uploaded files are removed.
 */
export function useAddImageEvidence(objectiveId: string, userId: string) {
  const invalidate = useInvalidate(objectiveId);
  return useMutation({
    mutationFn: async (input: {
      processed: ProcessedImage;
      title: string;
      description: string | null;
    }) => {
      const { image, thumb, width, height } = input.processed;
      const id = crypto.randomUUID();
      const base = `${userId}/${objectiveId}/${id}`;
      const imagePath = `${base}.${extensionForType(image.type)}`;
      const thumbPath = `${base}.thumb.webp`;
      const bucket = supabase.storage.from(EVIDENCE_BUCKET);

      const up1 = await bucket.upload(imagePath, image, { contentType: image.type, upsert: false });
      if (up1.error) throw new Error(`Upload failed: ${up1.error.message}`);
      const up2 = await bucket.upload(thumbPath, thumb, {
        contentType: 'image/webp',
        upsert: false,
      });
      if (up2.error) {
        await bucket.remove([imagePath]);
        throw new Error(`Upload failed: ${up2.error.message}`);
      }

      const { error } = await supabase.from('evidence_items').insert({
        id,
        objective_id: objectiveId,
        kind: 'image',
        title: input.title.trim(),
        description: input.description,
        image_path: imagePath,
        thumb_path: thumbPath,
        image_width: width,
        image_height: height,
      });
      if (error) {
        await bucket.remove([imagePath, thumbPath]);
        throw new Error(describeDbError(error));
      }
    },
    onSuccess: invalidate,
  });
}

export interface EvidencePatch {
  title: string;
  description: string | null;
  url?: string;
  note_body?: string;
}

/** Edits title/description and the link or note content. Links are re-classified (kind may change). */
export function useUpdateEvidence(objectiveId: string) {
  const invalidate = useInvalidate(objectiveId);
  return useMutation({
    mutationFn: async ({ item, patch }: { item: EvidenceItem; patch: EvidencePatch }) => {
      const update: Partial<EvidenceItem> = {
        title: patch.title.trim(),
        description: patch.description,
      };
      if (patch.url !== undefined && item.url !== null) {
        const link = classifyLink(patch.url);
        if (!link.ok) throw new Error('That is not a valid http or https link.');
        update.url = link.url;
        update.kind = link.kind;
      }
      if (patch.note_body !== undefined && item.kind === 'note') update.note_body = patch.note_body;
      const { error } = await supabase.from('evidence_items').update(update).eq('id', item.id);
      if (error) throw new Error(describeDbError(error));
    },
    onSuccess: invalidate,
  });
}

export function useDeleteEvidence(objectiveId: string) {
  const invalidate = useInvalidate(objectiveId);
  return useMutation({
    mutationFn: async (item: EvidenceItem) => {
      const paths = [item.image_path, item.thumb_path].filter((p): p is string => !!p);
      if (paths.length > 0) {
        const { error: storageError } = await supabase.storage.from(EVIDENCE_BUCKET).remove(paths);
        if (storageError) throw new Error(storageError.message);
      }
      const { error } = await supabase.from('evidence_items').delete().eq('id', item.id);
      if (error) throw new Error(describeDbError(error));
    },
    onSuccess: invalidate,
  });
}

const SIGNED_URL_SECONDS = 60 * 60;

/** Short-lived signed URL for a private image (research.md R5). Refreshed before it expires. */
export function useSignedImageUrl(path: string | null | undefined) {
  return useQuery({
    queryKey: evidenceKeys.signedUrl(path ?? ''),
    enabled: !!path,
    staleTime: (SIGNED_URL_SECONDS - 300) * 1000,
    gcTime: (SIGNED_URL_SECONDS - 300) * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage
        .from(EVIDENCE_BUCKET)
        .createSignedUrl(path!, SIGNED_URL_SECONDS);
      if (error) throw new Error(error.message);
      return data.signedUrl;
    },
  });
}
