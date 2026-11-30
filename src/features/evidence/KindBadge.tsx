import { Badge } from '@/components/ui/Badge';
import type { EvidenceItem } from './hooks';

const config: Record<
  EvidenceItem['kind'],
  { label: string; tone: 'blue' | 'purple' | 'neutral' | 'green' | 'amber' }
> = {
  jira: { label: 'Jira ticket', tone: 'blue' },
  bitbucket_pr: { label: 'Pull request', tone: 'purple' },
  link: { label: 'Link', tone: 'neutral' },
  image: { label: 'Screenshot', tone: 'green' },
  note: { label: 'Note', tone: 'amber' },
};

export function KindBadge({ kind }: { kind: EvidenceItem['kind'] }) {
  const { label, tone } = config[kind];
  return <Badge tone={tone}>{label}</Badge>;
}
