import { assertEquals } from 'jsr:@std/assert@1';
import { handleSendTestReminder, type SendTestDeps } from './handler.ts';
import type { StoredSubscription } from '../_shared/webpush.ts';

const subs: StoredSubscription[] = [
  { id: 'mine-1', user_id: 'me', endpoint: 'https://push.example/1', p256dh: 'p', auth: 'a', failure_count: 0 },
  { id: 'mine-2', user_id: 'me', endpoint: 'https://push.example/2', p256dh: 'p', auth: 'a', failure_count: 0 },
  { id: 'theirs', user_id: 'them', endpoint: 'https://push.example/3', p256dh: 'p', auth: 'a', failure_count: 0 },
];

function deps(sentTo: string[]): SendTestDeps {
  return {
    getUserId: async (jwt) => (jwt === 'valid' ? 'me' : null),
    store: {
      listSubscriptions: async ({ userId, endpoint } = {}) =>
        subs.filter((s) => s.user_id === userId && (!endpoint || s.endpoint === endpoint)),
      markSuccess: async () => {},
      setFailureCount: async () => {},
      deleteSubscription: async () => {},
    },
    send: async (s, payload) => {
      sentTo.push(s.id);
      assertEquals(JSON.parse(payload).data.test, true);
      return { ok: true, status: 201 };
    },
  };
}

const req = (jwt: string, body: unknown = {}) =>
  new Request('http://localhost/', { method: 'POST', headers: { Authorization: `Bearer ${jwt}` }, body: JSON.stringify(body) });

Deno.test('401 without a valid JWT', async () => {
  const res = await handleSendTestReminder(req('bad'), deps([]));
  assertEquals(res.status, 401);
});

Deno.test("sends to all of the caller's devices only", async () => {
  const sentTo: string[] = [];
  const res = await handleSendTestReminder(req('valid'), deps(sentTo));
  assertEquals(await res.json(), { sent: 2, failed: 0 });
  assertEquals(sentTo.sort(), ['mine-1', 'mine-2']);
});

Deno.test('can target a single endpoint', async () => {
  const sentTo: string[] = [];
  await handleSendTestReminder(req('valid', { endpoint: 'https://push.example/2' }), deps(sentTo));
  assertEquals(sentTo, ['mine-2']);
});

Deno.test("404 no-subscription when the caller has no devices (cannot target another user's endpoint)", async () => {
  const res = await handleSendTestReminder(req('valid', { endpoint: 'https://push.example/3' }), deps([]));
  assertEquals(res.status, 404);
  assertEquals(await res.json(), { error: 'no-subscription' });
});

Deno.test('answers CORS preflight', async () => {
  const res = await handleSendTestReminder(new Request('http://localhost/', { method: 'OPTIONS' }), deps([]));
  assertEquals(res.status, 200);
  assertEquals(res.headers.get('Access-Control-Allow-Origin'), '*');
});
