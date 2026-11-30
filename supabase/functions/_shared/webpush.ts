// Web Push sender — research.md R3. Wraps jsr:@negrel/webpush (WebCrypto, runs natively in Deno).
import * as webpush from 'jsr:@negrel/webpush@0.5.0';
import { decodeBase64Url, encodeBase64Url } from 'jsr:@std/encoding@1/base64url';

export interface StoredSubscription {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  failure_count: number;
}

export interface SendOptions {
  ttl: number;
  urgency: 'very-low' | 'low' | 'normal' | 'high';
  topic?: string;
}

export interface SendResult {
  ok: boolean;
  status: number;
}

export type PushSender = (sub: StoredSubscription, payload: string, options: SendOptions) => Promise<SendResult>;

/**
 * Converts the base64url VAPID keys printed by `npx web-push generate-vapid-keys`
 * (65-byte uncompressed public point, 32-byte private scalar) to the JWK pair the library imports.
 */
export function vapidKeysToJwk(publicKeyB64: string, privateKeyB64: string): webpush.ExportedVapidKeys {
  const pub = decodeBase64Url(publicKeyB64);
  if (pub.length !== 65 || pub[0] !== 0x04) throw new Error('VAPID_PUBLIC_KEY must be a base64url uncompressed P-256 point');
  const x = encodeBase64Url(pub.slice(1, 33));
  const y = encodeBase64Url(pub.slice(33, 65));
  const publicKey: JsonWebKey = { kty: 'EC', crv: 'P-256', x, y, ext: true };
  const privateKey: JsonWebKey = { ...publicKey, d: privateKeyB64 };
  return { publicKey, privateKey };
}

/** Creates a sender from the VAPID_* function secrets. Called once per function instance. */
export async function createPushSender(env: {
  VAPID_PUBLIC_KEY: string;
  VAPID_PRIVATE_KEY: string;
  VAPID_SUBJECT: string;
}): Promise<PushSender> {
  const vapidKeys = await webpush.importVapidKeys(vapidKeysToJwk(env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY));
  const server = await webpush.ApplicationServer.new({ contactInformation: env.VAPID_SUBJECT, vapidKeys });

  return async (sub, payload, options) => {
    const subscriber = server.subscribe({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } });
    try {
      await subscriber.pushTextMessage(payload, {
        ttl: options.ttl,
        urgency: options.urgency as webpush.Urgency,
        topic: options.topic,
      });
      return { ok: true, status: 201 };
    } catch (err) {
      if (err instanceof webpush.PushMessageError) return { ok: false, status: err.response.status };
      console.error('push send failed', err);
      return { ok: false, status: 0 };
    }
  };
}
