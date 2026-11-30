// T057: send-reminders logic with a fake clock, fake database and fake sender.
// Run: npm run test:functions
import { assertEquals } from 'jsr:@std/assert@1';
import { handleSendReminders } from './handler.ts';
import type { ReminderStore } from '../_shared/admin.ts';
import type { PauseSettings } from '../_shared/londonTime.ts';
import type { PushSender, StoredSubscription } from '../_shared/webpush.ts';

const SECRET = 'test-secret';
const WED_14_GMT = new Date('2027-01-13T14:00:00Z');
const WED_13_GMT = new Date('2027-01-13T13:00:00Z');
const SAT_14_GMT = new Date('2027-01-16T14:00:00Z');

function sub(id: string, user = 'u1', failure_count = 0): StoredSubscription {
  return { id, user_id: user, endpoint: `https://push.example/${id}`, p256dh: 'p', auth: 'a', failure_count };
}

function fakeStore(subs: StoredSubscription[], settings: Record<string, PauseSettings> = {}) {
  const runs = new Map<string, { sent: number; failed: number }>();
  const state = {
    subs: new Map(subs.map((s) => [s.id, { ...s }])),
    successes: [] as string[],
    runs,
  };
  const store: ReminderStore = {
    async claimRun(d) {
      if (runs.has(d)) return false;
      runs.set(d, { sent: 0, failed: 0 });
      return true;
    },
    async finishRun(d, sent, failed) {
      runs.set(d, { sent, failed });
    },
    async listSubscriptions() {
      return [...state.subs.values()];
    },
    async listSettings() {
      return new Map(Object.entries(settings));
    },
    async markSuccess(id) {
      state.successes.push(id);
      const s = state.subs.get(id);
      if (s) s.failure_count = 0;
    },
    async setFailureCount(id, count) {
      const s = state.subs.get(id);
      if (s) s.failure_count = count;
    },
    async deleteSubscription(id) {
      state.subs.delete(id);
    },
  };
  return { store, state };
}

function fakeSender(statusById: Record<string, number> = {}) {
  const calls: { id: string; payload: string; topic?: string; ttl: number }[] = [];
  const send: PushSender = async (s, payload, opts) => {
    calls.push({ id: s.id, payload, topic: opts.topic, ttl: opts.ttl });
    const status = statusById[s.id] ?? 201;
    return { ok: status >= 200 && status < 300, status };
  };
  return { send, calls };
}

function request(body: unknown = {}, secret = SECRET) {
  return new Request('http://localhost/functions/v1/send-reminders', {
    method: 'POST',
    headers: { Authorization: `Bearer ${secret}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

async function run(now: Date, store: ReminderStore, send: PushSender, body: unknown = {}, secret = SECRET) {
  const res = await handleSendReminders(request(body, secret), { now: () => now, cronSecret: SECRET, store, send });
  return { status: res.status, body: await res.json() };
}

Deno.test('rejects a wrong cron secret', async () => {
  const { store } = fakeStore([sub('a')]);
  const { send, calls } = fakeSender();
  const res = await run(WED_14_GMT, store, send, {}, 'nope');
  assertEquals(res.status, 401);
  assertEquals(calls.length, 0);
});

Deno.test('skips outside the 14:00 London window', async () => {
  const { store } = fakeStore([sub('a')]);
  const { send, calls } = fakeSender();
  assertEquals((await run(WED_13_GMT, store, send)).body, { status: 'skipped', reason: 'outside-window' });
  assertEquals(calls.length, 0);
});

Deno.test('skips on Saturday', async () => {
  const { store } = fakeStore([sub('a')]);
  const { send, calls } = fakeSender();
  assertEquals((await run(SAT_14_GMT, store, send)).body.reason, 'outside-window');
  assertEquals(calls.length, 0);
});

Deno.test('sends once per London date (second call is already-sent)', async () => {
  const { store, state } = fakeStore([sub('a'), sub('b')]);
  const { send, calls } = fakeSender();
  const first = await run(WED_14_GMT, store, send);
  assertEquals(first.body, { status: 'sent', runDate: '2027-01-13', sent: 2, failed: 0, removed: 0 });
  const second = await run(WED_14_GMT, store, send);
  assertEquals(second.body, { status: 'skipped', reason: 'already-sent' });
  assertEquals(calls.length, 2);
  assertEquals(state.runs.get('2027-01-13'), { sent: 2, failed: 0 });
  // payload + options per contracts/push-payload.md and research.md R3
  const payload = JSON.parse(calls[0]!.payload);
  assertEquals(payload.url, '/reminder');
  assertEquals(payload.tag, 'daily-reminder');
  assertEquals(calls[0]!.topic, 'daily-reminder');
  assertEquals(calls[0]!.ttl, 14400);
});

Deno.test('does not send to a paused user; missing settings row counts as not paused', async () => {
  const { store } = fakeStore([sub('a', 'paused-user'), sub('b', 'no-settings-user'), sub('c', 'resumed-user')], {
    'paused-user': { paused: true, paused_until: null },
    'resumed-user': { paused: true, paused_until: '2027-01-12' }, // resumed the day after
  });
  const { send, calls } = fakeSender();
  await run(WED_14_GMT, store, send);
  assertEquals(calls.map((c) => c.id).sort(), ['b', 'c']);
});

Deno.test('deletes a subscription on 410 and 404', async () => {
  const { store, state } = fakeStore([sub('gone'), sub('missing'), sub('ok')]);
  const { send } = fakeSender({ gone: 410, missing: 404 });
  const res = await run(WED_14_GMT, store, send);
  assertEquals(res.body, { status: 'sent', runDate: '2027-01-13', sent: 1, failed: 2, removed: 2 });
  assertEquals([...state.subs.keys()], ['ok']);
});

Deno.test('increments failure_count and deletes on the fifth consecutive failure', async () => {
  const { store, state } = fakeStore([sub('flaky', 'u1', 1), sub('dying', 'u1', 4)]);
  const { send } = fakeSender({ flaky: 500, dying: 503 });
  const res = await run(WED_14_GMT, store, send);
  assertEquals(res.body.removed, 1);
  assertEquals(state.subs.get('flaky')?.failure_count, 2);
  assertEquals(state.subs.has('dying'), false);
});

Deno.test('force skips the time window but not the idempotency check', async () => {
  const { store } = fakeStore([sub('a')]);
  const { send, calls } = fakeSender();
  assertEquals((await run(SAT_14_GMT, store, send, { force: true })).body.status, 'sent');
  assertEquals((await run(SAT_14_GMT, store, send, { force: true })).body.reason, 'already-sent');
  assertEquals(calls.length, 1);
});

Deno.test('a success resets failure_count', async () => {
  const { store, state } = fakeStore([sub('a', 'u1', 3)]);
  const { send } = fakeSender();
  await run(WED_14_GMT, store, send);
  assertEquals(state.subs.get('a')?.failure_count, 0);
  assertEquals(state.successes, ['a']);
});
