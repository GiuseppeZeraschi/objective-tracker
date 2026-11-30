import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { TextArea } from '@/components/ui/TextArea';
import { TextInput } from '@/components/ui/TextInput';
import { useToast } from '@/components/ui/Toast';
import { NoteEvidenceInput, type NoteEvidenceValues } from './schemas';
import { useAddNoteEvidence } from './hooks';

/** Written note evidence, e.g. positive feedback received (US2 scenario 4). */
export function AddNoteEvidence({
  objectiveId,
  onSaved,
}: {
  objectiveId: string;
  onSaved: () => void;
}) {
  const toast = useToast();
  const add = useAddNoteEvidence(objectiveId);
  const { register, handleSubmit, reset, formState } = useForm<NoteEvidenceValues>({
    resolver: zodResolver(NoteEvidenceInput),
    defaultValues: { title: '', note_body: '' },
  });

  const onSubmit = handleSubmit(async (v) => {
    try {
      await add.mutateAsync(v);
      toast.success('Note added');
      reset();
      onSaved();
    } catch (e) {
      toast.error((e as Error).message);
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <Field label="Title" error={formState.errors.title?.message}>
        <TextInput
          autoFocus
          maxLength={200}
          placeholder="e.g. Feedback from the product team"
          {...register('title')}
        />
      </Field>
      <Field label="Note" error={formState.errors.note_body?.message}>
        <TextArea rows={6} maxLength={10000} {...register('note_body')} />
      </Field>
      <div>
        <Button type="submit" busy={formState.isSubmitting}>
          Add note
        </Button>
      </div>
    </form>
  );
}
