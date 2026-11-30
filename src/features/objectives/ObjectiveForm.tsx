import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { TextArea } from '@/components/ui/TextArea';
import { TextInput } from '@/components/ui/TextInput';
import { ObjectiveInput, type ObjectiveValues } from './schemas';

interface Props {
  initial?: Partial<ObjectiveValues>;
  submitLabel: string;
  onSubmit: (values: ObjectiveValues) => Promise<void>;
  onCancel: () => void;
}

/** Shared create/edit form (FR-001, FR-003). */
export function ObjectiveForm({ initial, submitLabel, onSubmit, onCancel }: Props) {
  const { register, handleSubmit, formState } = useForm<ObjectiveValues>({
    resolver: zodResolver(ObjectiveInput),
    defaultValues: { title: '', description: '', target_date: '', ...initial },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex max-w-2xl flex-col gap-4">
      <Field label="Title" error={formState.errors.title?.message}>
        <TextInput autoFocus maxLength={200} {...register('title')} />
      </Field>
      <Field
        label="Description"
        optional
        hint="What does success look like?"
        error={formState.errors.description?.message}
      >
        <TextArea rows={6} maxLength={5000} {...register('description')} />
      </Field>
      <Field label="Target date" optional error={formState.errors.target_date?.message}>
        <TextInput type="date" className="max-w-xs" {...register('target_date')} />
      </Field>
      <div className="flex gap-2">
        <Button type="submit" busy={formState.isSubmitting}>
          {submitLabel}
        </Button>
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
