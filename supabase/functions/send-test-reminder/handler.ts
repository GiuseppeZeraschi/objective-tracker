// Pure handler for send-test-reminder (FR-022). Contract: contracts/edge-functions.md
// Ignores paused state and the time window; never touches reminder_runs.
import { buildReminderPayload } from '../_shared/payload.ts';
import { deliver, REMINDER_TTL_SECONDS } from '../_shared/delivery.ts';
import { json, type ReminderStore } from '../_shared/admin.ts';
import type { PushSender } from '../_shared/webpush.ts';

export const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export interface SendTestDeps {
  /** Resolves the caller's user id from their JWT, or null if invalid. */
  getUserId: (jwt: string) => Promise<string | null>;
  store: Pick<ReminderStore, 'listSubscriptions' | 'markSuccess' | 'setFailureCount' | 'deleteSubscription'>;
  send: PushSender;
}

export async function handleSendTestReminder(req: Request, deps: SendTestDeps): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'method-not-allowed' }, 405, corsHeaders);

  const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const userId = jwt ? await deps.getUserId(jwt) : null;
  if (!userId) return json({ error: 'unauthorized' }, 401, corsHeaders);

  let endpoint: string | undefined;
  try {
    const body = await req.json();
    if (typeof body?.endpoint === 'string' && body.endpoint) endpoint = body.endpoint;
  } catch {
    // no body
  }

  // Always scoped to the caller's own subscriptions
  const subs = await deps.store.listSubscriptions({ userId, endpoint });
  if (subs.length === 0) return json({ error: 'no-subscription' }, 404, corsHeaders);

  const payload = JSON.stringify(buildReminderPayload({ test: true }));
  const { sent, failed } = await deliver(
    subs,
    payload,
    { ttl: REMINDER_TTL_SECONDS, urgency: 'high', topic: 'test-reminder' },
    deps.send,
    {
      markSuccess: deps.store.markSuccess,
      setFailureCount: deps.store.setFailureCount,
      deleteSubscription: deps.store.deleteSubscription,
    },
  );
  return json({ sent, failed }, 200, corsHeaders);
}
