// Exercises the real VAPID key conversion + RFC 8291 encryption against a local fake push service.
import { assert, assertEquals, assertMatch } from 'jsr:@std/assert@1';
import { encodeBase64Url } from 'jsr:@std/encoding@1/base64url';
import { createPushSender } from './webpush.ts';

/** Keys in the same base64url format `npx web-push generate-vapid-keys` prints. */
async function webPushStyleVapidKeys() {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const raw = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
  return { publicKey: encodeBase64Url(raw), privateKey: jwk.d! };
}

/** A browser-like subscription: ECDH P-256 public key + 16-byte auth secret. */
async function browserSubscriptionKeys() {
  const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const raw = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
  return { p256dh: encodeBase64Url(raw), auth: encodeBase64Url(crypto.getRandomValues(new Uint8Array(16))) };
}

Deno.test('sends an encrypted, VAPID-signed push with TTL/Urgency/Topic headers', async () => {
  let seen: Headers | null = null;
  let bodyLength = 0;
  const server = Deno.serve({ port: 0, onListen() {} }, async (req) => {
    seen = new Headers(req.headers);
    bodyLength = (await req.arrayBuffer()).byteLength;
    return new Response(null, { status: 201 });
  });
  const { port } = server.addr as Deno.NetAddr;

  try {
    const vapid = await webPushStyleVapidKeys();
    const send = await createPushSender({
      VAPID_PUBLIC_KEY: vapid.publicKey,
      VAPID_PRIVATE_KEY: vapid.privateKey,
      VAPID_SUBJECT: 'mailto:test@example.com',
    });
    const keys = await browserSubscriptionKeys();
    const result = await send(
      { id: '1', user_id: 'u', endpoint: `http://localhost:${port}/push/abc`, failure_count: 0, ...keys },
      JSON.stringify({ title: 'hi' }),
      { ttl: 14400, urgency: 'high', topic: 'daily-reminder' },
    );

    assertEquals(result, { ok: true, status: 201 });
    assert(seen);
    const h = seen as Headers;
    assertEquals(h.get('Content-Encoding'), 'aes128gcm');
    assertEquals(h.get('TTL'), '14400');
    assertEquals(h.get('Urgency'), 'high');
    assertEquals(h.get('Topic'), 'daily-reminder');
    assertMatch(h.get('Authorization') ?? '', new RegExp(`^vapid t=[\\w-]+\\.[\\w-]+\\.[\\w-]+, k=${vapid.publicKey}$`));
    assert(bodyLength > 0);
  } finally {
    await server.shutdown();
  }
});

Deno.test('reports the push service status on failure', async () => {
  const server = Deno.serve({ port: 0, onListen() {} }, () => new Response('gone', { status: 410 }));
  const { port } = server.addr as Deno.NetAddr;
  try {
    const vapid = await webPushStyleVapidKeys();
    const send = await createPushSender({ VAPID_PUBLIC_KEY: vapid.publicKey, VAPID_PRIVATE_KEY: vapid.privateKey, VAPID_SUBJECT: 'mailto:t@example.com' });
    const keys = await browserSubscriptionKeys();
    const result = await send({ id: '1', user_id: 'u', endpoint: `http://localhost:${port}/x`, failure_count: 0, ...keys }, '{}', { ttl: 60, urgency: 'high' });
    assertEquals(result, { ok: false, status: 410 });
  } finally {
    await server.shutdown();
  }
});
