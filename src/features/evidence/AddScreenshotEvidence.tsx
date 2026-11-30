import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { TextArea } from '@/components/ui/TextArea';
import { TextInput } from '@/components/ui/TextInput';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/app/AuthProvider';
import {
  ACCEPTED_IMAGE_TYPES,
  fileFromClipboard,
  fileFromDrop,
  IMAGE_ACCEPT_ATTR,
  isHeic,
  processImage,
  validateImageFile,
  type ProcessingStep,
} from '@/lib/images';
import { useAddImageEvidence } from './hooks';
import { emptyToNull } from './schemas';

const stepLabels: Record<ProcessingStep | 'uploading', string> = {
  converting: 'Converting HEIC image…',
  compressing: 'Compressing…',
  thumbnail: 'Creating thumbnail…',
  uploading: 'Uploading…',
};

function titleFromFileName(name: string): string {
  return name.replace(/\.[^.]+$/, '').slice(0, 200);
}

/**
 * Screenshot evidence on the laptop: choose a file, drag and drop, or paste (Cmd/Ctrl+V) — FR-010, FR-011.
 */
export function AddScreenshotEvidence({
  objectiveId,
  onSaved,
}: {
  objectiveId: string;
  onSaved: () => void;
}) {
  const { user } = useAuth();
  const toast = useToast();
  const add = useAddImageEvidence(objectiveId, user!.id);
  const inputRef = useRef<HTMLInputElement>(null);
  const hintId = useId();
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [titleError, setTitleError] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [step, setStep] = useState<ProcessingStep | 'uploading' | null>(null);
  const [dragging, setDragging] = useState(false);

  const accept = (candidate: File | null) => {
    if (!candidate) return;
    const result = validateImageFile(candidate);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setError(null);
    setFile(candidate);
    setTitle((t) => t || titleFromFileName(candidate.name));
  };

  // Preview (browsers other than Safari cannot render HEIC, so no preview until converted on save)
  const preview = useMemo(() => (file && !isHeic(file) ? URL.createObjectURL(file) : null), [file]);
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  // Paste anywhere while this panel is open. Text pastes are left alone.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const pasted = fileFromClipboard(e.clipboardData);
      if (pasted) {
        e.preventDefault();
        accept(pasted);
      }
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, []);

  const reset = () => {
    setFile(null);
    setTitle('');
    setDescription('');
    setError(null);
    setTitleError(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Choose, drop or paste an image first.');
      return;
    }
    const trimmed = title.trim();
    if (!trimmed || trimmed.length > 200) {
      setTitleError(trimmed ? 'Title must be 200 characters or fewer' : 'Enter a title');
      return;
    }
    setTitleError(null);
    try {
      const processed = await processImage(file, setStep);
      setStep('uploading');
      await add.mutateAsync({ processed, title: trimmed, description: emptyToNull(description) });
      toast.success('Screenshot added');
      reset();
      onSaved();
    } catch (err) {
      toast.error((err as Error).message || 'Could not add the screenshot.');
    } finally {
      setStep(null);
    }
  };

  const busy = step !== null;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          accept(fileFromDrop(e.dataTransfer));
        }}
        aria-describedby={hintId}
        data-testid="screenshot-dropzone"
        className={`flex flex-col items-center gap-3 rounded-lg border-2 border-dashed p-6 text-center ${
          dragging ? 'border-accent-500 bg-blue-50' : 'border-gray-300 bg-gray-50'
        }`}
      >
        {preview ? (
          <img
            src={preview}
            alt="Preview of the selected screenshot"
            className="max-h-64 rounded border border-gray-200 object-contain"
          />
        ) : file ? (
          <p className="text-sm text-gray-700">{file.name} (preview shown after it is converted)</p>
        ) : (
          <p className="text-sm text-gray-700">
            Drag a screenshot here, paste it with Ctrl/Cmd + V, or
          </p>
        )}
        <Button variant="secondary" onClick={() => inputRef.current?.click()} disabled={busy}>
          {file ? 'Choose a different file' : 'Choose file'}
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept={IMAGE_ACCEPT_ATTR}
          className="sr-only"
          tabIndex={-1}
          aria-label="Screenshot file"
          onChange={(e) => accept(e.target.files?.[0] ?? null)}
        />
        <p id={hintId} className="text-xs text-gray-600">
          {ACCEPTED_IMAGE_TYPES.label}, up to 10 MB.
        </p>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <Field label="Title" error={titleError ?? undefined}>
        <TextInput value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
      </Field>
      <Field label="Description" optional>
        <TextArea
          rows={3}
          maxLength={5000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </Field>
      <div className="flex items-center gap-3">
        <Button type="submit" busy={busy}>
          Add screenshot
        </Button>
        {step && (
          <span role="status" className="text-sm text-gray-600">
            {stepLabels[step]}
          </span>
        )}
      </div>
    </form>
  );
}
