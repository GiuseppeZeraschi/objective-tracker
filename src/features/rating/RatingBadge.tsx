import { Badge } from '@/components/ui/Badge';
import { ratingLabel, toRating } from '@/lib/ratings';

const tones = { 1: 'red', 2: 'amber', 3: 'green', 4: 'purple' } as const;

export function RatingBadge({ rating }: { rating: number | null }) {
  const r = toRating(rating);
  if (r === null) {
    return (
      <Badge tone="neutral" className="border border-dashed border-gray-400 bg-white">
        {ratingLabel(null)}
      </Badge>
    );
  }
  return <Badge tone={tones[r]}>{ratingLabel(r)}</Badge>;
}
