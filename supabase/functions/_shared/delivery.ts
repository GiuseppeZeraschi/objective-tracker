// Sends a payload to subscriptions and applies the clean-up rules in contracts/edge-functions.md:
//   2xx → last_success_at = now, failure_count = 0
//   404/410 → delete subscription
//   other → failure_count + 1, delete when it reaches 5
import type { PushSender, SendOptions, StoredSubscription } from './webpush.ts';

export const MAX_FAILURES = 5;
export const REMINDER_TTL_SECONDS = 4 * 60 * 60; // research.md R3: reminders older than 4 hours are dropped

export interface SubscriptionStore {
  markSuccess(id: string): Promise<void>;
  setFailureCount(id: string, count: number): Promise<void>;
  deleteSubscription(id: string): Promise<void>;
}

export interface DeliveryResult {
  sent: number;
  failed: number;
  removed: number;
}

export async function deliver(
  subs: StoredSubscription[],
  payload: string,
  options: SendOptions,
  send: PushSender,
  store: SubscriptionStore,
): Promise<DeliveryResult> {
  const result: DeliveryResult = { sent: 0, failed: 0, removed: 0 };
  await Promise.all(
    subs.map(async (sub) => {
      const { ok, status } = await send(sub, payload, options);
      if (ok) {
        result.sent++;
        await store.markSuccess(sub.id);
        return;
      }
      result.failed++;
      if (status === 404 || status === 410) {
        result.removed++;
        await store.deleteSubscription(sub.id);
        return;
      }
      const count = sub.failure_count + 1;
      if (count >= MAX_FAILURES) {
        result.removed++;
        await store.deleteSubscription(sub.id);
      } else {
        await store.setFailureCount(sub.id, count);
      }
    }),
  );
  return result;
}
