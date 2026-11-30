import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Field } from '@/components/ui/Field';
import { TextArea } from '@/components/ui/TextArea';
import { TextInput } from '@/components/ui/TextInput';
import { useToast } from '@/components/ui/Toast';
import { classifyLink } from '@/lib/classifyLink';
import { emptyToNull, LinkEvidenceInput } from './schemas';
import { findDuplicateLink, useAddLinkEvidence } from './hooks';
import { KindBadge } from './KindBadge';

// Title may be left blank in the form: it falls back to the recognised reference or the host name.
const LinkForm = LinkEvidenceInput.extend({
  title: z.string().trim().max(200, 'Title must be 200 characters or fewer'),
});
type LinkFormValues = z.infer<typeof LinkForm>;

/** Jira / Bitbucket / general link evidence (FR-008, FR-009, FR-013). */
export function AddLinkEvidence({
  objectiveId,
  onSaved,
}: {
  objectiveId: string;
  onSaved: () => void;
}) {
  const toast = useToast();
  const add = useAddLinkEvidence(objectiveId);
  const [pending, setPending] = useState<{
    url: string;
    title: string;
    description: string | null;
  } | null>(null);
  const { register, handleSubmit, control, setError, reset, formState } = useForm<LinkFormValues>({
    resolver: zodResolver(LinkForm),
    defaultValues: { url: '', title: '', description: '' },
  });
  const url = useWatch({ control, name: 'url' });
  const classified = url.trim() ? classifyLink(url) : null;
  const suggestedTitle = classified?.ok ? classified.reference : '';

  const save = async (values: { url: string; title: string; description: string | null }) => {
    try {
      await add.mutateAsync(values);
      toast.success('Link added');
      reset();
      onSaved();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const onSubmit = handleSubmit(async (v) => {
    const link = classifyLink(v.url);
    if (!link.ok) {
      setError('url', {
        message:
          link.error === 'unsupported-scheme'
            ? 'Only http and https links are supported.'
            : 'That is not a valid link.',
      });
      return;
    }
    const values = {
      url: link.url,
      title: v.title.trim() || link.reference,
      description: emptyToNull(v.description),
    };
    if (await findDuplicateLink(objectiveId, link.url)) {
      setPending(values);
      return;
    }
    await save(values);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <Field
        label="Link"
        hint="Jira tickets and Bitbucket pull requests are recognised automatically."
        error={formState.errors.url?.message}
      >
        <TextInput
          type="url"
          inputMode="url"
          placeholder="https://…"
          autoFocus
          {...register('url')}
        />
      </Field>
      {classified?.ok && (
        <p className="-mt-2 flex items-center gap-2 text-sm text-gray-700" aria-live="polite">
          Recognised as <KindBadge kind={classified.kind} />
        </p>
      )}
      <Field label="Title" optional={!!suggestedTitle} error={formState.errors.title?.message}>
        <TextInput
          placeholder={suggestedTitle || 'What does this show?'}
          maxLength={200}
          {...register('title')}
        />
      </Field>
      <Field label="Description" optional error={formState.errors.description?.message}>
        <TextArea rows={3} maxLength={5000} {...register('description')} />
      </Field>
      <div>
        <Button type="submit" busy={formState.isSubmitting || add.isPending}>
          Add link
        </Button>
      </div>
      <ConfirmDialog
        open={!!pending}
        title="Link already added"
        confirmLabel="Add anyway"
        busy={add.isPending}
        onCancel={() => setPending(null)}
        onConfirm={async () => {
          if (pending) await save(pending);
          setPending(null);
        }}
      >
        This objective already has evidence with the same link. Add it again?
      </ConfirmDialog>
    </form>
  );
}
