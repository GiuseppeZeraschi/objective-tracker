/**
 * App-level row types refined from the generated src/lib/database.types.ts (which is regenerated with
 * `npm run db:types`, so it must not be edited). Postgres reports every view column as nullable and
 * CHECK-constrained text as plain `string`; these types restore the guarantees from data-model.md.
 */
import type { Database, Tables } from './database.types';

export type EvidenceKind = 'jira' | 'bitbucket_pr' | 'link' | 'image' | 'note';

/** data-model.md › evidence_items (kind narrowed to its CHECK values). */
export type EvidenceRow = Omit<Tables<'evidence_items'>, 'kind'> & { kind: EvidenceKind };

type OverviewRaw = Database['public']['Views']['objective_overview']['Row'];
type NullableObjectiveColumns = 'description' | 'target_date' | 'rating' | 'rating_updated_at';

/** objective_overview row: objectives columns (NOT NULL where the table says so) + evidence_count. */
export type ObjectiveOverviewRow = {
  [K in Exclude<keyof OverviewRaw, NullableObjectiveColumns>]: NonNullable<OverviewRaw[K]>;
} & Pick<OverviewRaw, NullableObjectiveColumns>;
