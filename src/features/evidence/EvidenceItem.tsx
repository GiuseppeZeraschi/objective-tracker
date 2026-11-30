import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Field } from '@/components/ui/Field';
import { TextArea } from '@/components/ui/TextArea';
import { TextInput } from '@/components/ui/TextInput';
import { useToast } from '@/components/ui/Toast';
import { formatDateTime } from '@/lib/dates';
import {
  useDeleteEvidence,
  useSignedImageUrl,
  useUpdateEvidence,
  type EvidenceItem as Item,
} from './hooks';
import { ImageViewer } from './ImageViewer';
import { KindBadge } from './KindBadge';
import { EvidenceEditInput, emptyToNull } from './schemas';

const EditForm = EvidenceEditInput.extend({
  url: z.string().optional(),
  note_body: z.string().max(10000, 'Note must be 10,000 characters or fewer').optional(),
});
type EditValues = z.infer<typeof EditForm>;

function Thumbnail({ item, onOpen }: { item: Item; onOpen: () => void }) {
  const { data: url } = useSignedImageUrl(item.thumb_path ?? item.image_path);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="block overflow-hidden rounded border border-gray-200 bg-gray-100"
      aria-label={`Open screenshot “${item.title}” full size`}
      style={{ width: 160, height: 100 }}
    >
      {url ? (
        <img src={url} alt="" className="size-full object-cover" />
      ) : (
        <span className="sr-only">Loading</span>
      )}
    </button>
  );
}

export function EvidenceItemCard({ item }: { item: Item }) {
  const toast = useToast();
  const update = useUpdateEvidence(item.objective_id);
  const remove = useDeleteEvidence(item.objective_id);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [viewing, setViewing] = useState(false);
  const isLink = item.url !== null;

  const { register, handleSubmit, formState, reset } = useForm<EditValues>({
    resolver: zodResolver(EditForm),
    defaultValues: {
      title: item.title,
      description: item.description ?? '',
      url: item.url ?? undefined,
      note_body: item.note_body ?? undefined,
    },
  });

  const onSave = handleSubmit(async (v) => {
    try {
      await update.mutateAsync({
        item,
        patch: {
          title: v.title,
          description: emptyToNull(v.description),
          url: isLink ? v.url : undefined,
          note_body: item.kind === 'note' ? v.note_body : undefined,
        },
      });
      toast.success('Evidence updated');
      setEditing(false);
    } catch (e) {
      toast.error((e as Error).message);
    }
  });

  return (
    <li className="rounded-lg border border-gray-200 bg-white p-4">
      {editing ? (
        <form onSubmit={onSave} noValidate className="flex flex-col gap-3">
          {isLink && (
            <Field label="Link" error={formState.errors.url?.message}>
              <TextInput type="url" {...register('url')} />
            </Field>
          )}
          <Field label="Title" error={formState.errors.title?.message}>
            <TextInput maxLength={200} {...register('title')} />
          </Field>
          {item.kind === 'note' && (
            <Field label="Note" error={formState.errors.note_body?.message}>
              <TextArea rows={5} maxLength={10000} {...register('note_body')} />
            </Field>
          )}
          <Field label="Description" optional error={formState.errors.description?.message}>
            <TextArea rows={3} maxLength={5000} {...register('description')} />
          </Field>
          <div className="flex gap-2">
            <Button type="submit" busy={formState.isSubmitting}>
              Save
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                reset();
                setEditing(false);
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex gap-4">
          {item.kind === 'image' && <Thumbnail item={item} onOpen={() => setViewing(true)} />}
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <KindBadge kind={item.kind} />
              <span className="text-xs text-gray-600">Added {formatDateTime(item.created_at)}</span>
            </div>
            {item.url ? (
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="break-words font-medium text-accent-600 hover:underline"
              >
                {item.title}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            ) : item.kind === 'image' ? (
              <button
                type="button"
                onClick={() => setViewing(true)}
                className="text-left font-medium text-accent-600 hover:underline"
              >
                {item.title}
              </button>
            ) : (
              <p className="font-medium">{item.title}</p>
            )}
            {item.url && <p className="truncate text-xs text-gray-500">{item.url}</p>}
            {item.note_body && (
              <p className="whitespace-pre-wrap text-sm text-gray-800">{item.note_body}</p>
            )}
            {item.description && (
              <p className="whitespace-pre-wrap text-sm text-gray-700">{item.description}</p>
            )}
          </div>
          <div className="flex shrink-0 items-start gap-1">
            <Button
              variant="ghost"
              onClick={() => setEditing(true)}
              aria-label={`Edit “${item.title}”`}
            >
              Edit
            </Button>
            <Button
              variant="ghost"
              onClick={() => setConfirmDelete(true)}
              aria-label={`Delete “${item.title}”`}
              className="text-red-700"
            >
              Delete
            </Button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete}
        title="Delete evidence?"
        confirmLabel="Delete"
        destructive
        busy={remove.isPending}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          try {
            await remove.mutateAsync(item);
            toast.success('Evidence deleted');
          } catch (e) {
            toast.error((e as Error).message);
          } finally {
            setConfirmDelete(false);
          }
        }}
      >
        “{item.title}” will be permanently deleted.
      </ConfirmDialog>
      {item.kind === 'image' && (
        <ImageViewer item={item} open={viewing} onClose={() => setViewing(false)} />
      )}
    </li>
  );
}
