import { useId } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';
import { useSignedImageUrl, type EvidenceItem } from './hooks';

/** Full-size image in a modal, loaded through a short-lived signed URL (FR-011). */
export function ImageViewer({
  item,
  open,
  onClose,
}: {
  item: EvidenceItem;
  open: boolean;
  onClose: () => void;
}) {
  const titleId = useId();
  const { data: url, isLoading, error } = useSignedImageUrl(open ? item.image_path : null);
  return (
    <Modal
      open={open}
      onClose={onClose}
      labelledBy={titleId}
      className="max-h-[95vh] w-[min(95vw,1600px)]"
    >
      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-4">
          <h2 id={titleId} className="font-semibold">
            {item.title}
          </h2>
          <div className="flex gap-2">
            {url && (
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center px-3 text-sm text-accent-600 underline"
              >
                Open in new tab
              </a>
            )}
            <Button variant="secondary" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
        {isLoading && <Spinner label="Loading image" />}
        {error && <p className="text-sm text-red-700">Could not load the image.</p>}
        {url && (
          <img src={url} alt={item.title} className="mx-auto max-h-[80vh] w-auto object-contain" />
        )}
      </div>
    </Modal>
  );
}
