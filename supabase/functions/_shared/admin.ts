// Service-role Supabase client and the store used by both functions. Server-side only.
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import type { StoredSubscription } from './webpush.ts';
import type { SubscriptionStore } from './delivery.ts';
import type { PauseSettings } from './londonTime.ts';

export function adminClient(): SupabaseClient {
  const url = Deno.env.get('SUPABASE_URL');
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !key) throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set');
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export interface ReminderStore extends SubscriptionStore {
  /** Inserts the run row; false if one already exists for that London date. */
  claimRun(runDate: string): Promise<boolean>;
  finishRun(runDate: string, sent: number, failed: number): Promise<void>;
  listSubscriptions(filter?: { userId?: string; endpoint?: string }): Promise<StoredSubscription[]>;
  listSettings(): Promise<Map<string, PauseSettings>>;
}

const SUB_COLUMNS = 'id, user_id, endpoint, p256dh, auth, failure_count';

export function supabaseStore(db: SupabaseClient): ReminderStore {
  const check = (error: { message: string } | null) => {
    if (error) throw new Error(error.message);
  };
  return {
    async claimRun(runDate) {
      const { data, error } = await db
        .from('reminder_runs')
        .upsert({ run_date: runDate }, { onConflict: 'run_date', ignoreDuplicates: true })
        .select('run_date');
      check(error);
      return (data ?? []).length > 0;
    },
    async finishRun(runDate, sent, failed) {
      const { error } = await db.from('reminder_runs').update({ sent_count: sent, failed_count: failed }).eq('run_date', runDate);
      check(error);
    },
    async listSubscriptions(filter = {}) {
      let q = db.from('push_subscriptions').select(SUB_COLUMNS);
      if (filter.userId) q = q.eq('user_id', filter.userId);
      if (filter.endpoint) q = q.eq('endpoint', filter.endpoint);
      const { data, error } = await q;
      check(error);
      return (data ?? []) as StoredSubscription[];
    },
    async listSettings() {
      const { data, error } = await db.from('reminder_settings').select('user_id, paused, paused_until');
      check(error);
      return new Map((data ?? []).map((r) => [r.user_id as string, { paused: r.paused, paused_until: r.paused_until }]));
    },
    async markSuccess(id) {
      const { error } = await db
        .from('push_subscriptions')
        .update({ last_success_at: new Date().toISOString(), failure_count: 0 })
        .eq('id', id);
      check(error);
    },
    async setFailureCount(id, count) {
      const { error } = await db.from('push_subscriptions').update({ failure_count: count }).eq('id', id);
      check(error);
    },
    async deleteSubscription(id) {
      const { error } = await db.from('push_subscriptions').delete().eq('id', id);
      check(error);
    },
  };
}

export function json(body: unknown, status = 200, headers: HeadersInit = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}
