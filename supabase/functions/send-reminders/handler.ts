// Pure request handler for send-reminders (dependencies injected so it can be tested — T056/T057).
// Contract: specs/001-objective-tracker/contracts/edge-functions.md
import { isEffectivelyPaused, isReminderWindow, londonParts } from '../_shared/londonTime.ts';
import { buildReminderPayload } from '../_shared/payload.ts';
import { deliver, REMINDER_TTL_SECONDS } from '../_shared/delivery.ts';
import { json, type ReminderStore } from '../_shared/admin.ts';
import type { PushSender } from '../_shared/webpush.ts';

export interface SendRemindersDeps {
  now: () => Date;
  cronSecret: string;
  store: ReminderStore;
  send: PushSender;
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function handleSendReminders(req: Request, deps: SendRemindersDeps): Promise<Response> {
  if (req.method !== 'POST') return json({ error: 'method-not-allowed' }, 405);

  const auth = req.headers.get('Authorization') ?? '';
  if (!deps.cronSecret || !timingSafeEqual(auth, `Bearer ${deps.cronSecret}`)) {
    return json({ error: 'unauthorized' }, 401);
  }

  let force = false;
  try {
    const body = await req.json();
    force = body?.force === true;
  } catch {
    // empty or invalid body → {}
  }

  const now = deps.now();
  if (!force && !isReminderWindow(now)) {
    return json({ status: 'skipped', reason: 'outside-window' });
  }

  const runDate = londonParts(now).date;
  if (!(await deps.store.claimRun(runDate))) {
    return json({ status: 'skipped', reason: 'already-sent' });
  }

  const [subs, settings] = await Promise.all([deps.store.listSubscriptions(), deps.store.listSettings()]);
  const recipients = subs.filter((s) => !isEffectivelyPaused(settings.get(s.user_id), runDate));

  const payload = JSON.stringify(buildReminderPayload({ test: false, runDate }));
  const result = await deliver(
    recipients,
    payload,
    { ttl: REMINDER_TTL_SECONDS, urgency: 'high', topic: 'daily-reminder' },
    deps.send,
    deps.store,
  );

  await deps.store.finishRun(runDate, result.sent, result.failed);
  return json({ status: 'sent', runDate, ...result });
}
