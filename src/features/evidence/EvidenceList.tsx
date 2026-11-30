import { Spinner } from '@/components/ui/Spinner';
import { useEvidence } from './hooks';
import { EvidenceItemCard } from './EvidenceItem';

/** Evidence for one objective, newest first (FR-006 – FR-013). */
export function EvidenceList({ objectiveId }: { objectiveId: string }) {
  const { data: items = [], isLoading, error } = useEvidence(objectiveId);
  if (isLoading) return <Spinner label="Loading evidence" />;
  if (error) return <p className="text-sm text-red-700">{error.message}</p>;
  if (items.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-gray-300 p-6 text-center text-sm text-gray-600">
        No evidence yet. Add a link, screenshot or note above.
      </p>
    );
  }
  return (
    <ul className="flex flex-col gap-3" aria-label="Evidence">
      {items.map((item) => (
        <EvidenceItemCard key={item.id} item={item} />
      ))}
    </ul>
  );
}
