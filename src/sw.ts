/// <reference lib="webworker" />
// Service worker — contracts/push-payload.md (T017 base, T059 push handling)
import { cleanupOutdatedCaches, precacheAndRoute, type PrecacheEntry } from 'workbox-precaching';
import { clientsClaim } from 'workbox-core';

declare let self: ServiceWorkerGlobalScope & { __WB_MANIFEST: Array<PrecacheEntry | string> };

self.skipWaiting();
clientsClaim();
cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

interface ReminderPayload {
  title?: string;
  body?: string;
  tag?: string;
  url?: string;
}

function parsePayload(data: PushMessageData | null): ReminderPayload {
  try {
    return (data?.json() as ReminderPayload | undefined) ?? {};
  } catch {
    return {};
  }
}

const DEFAULT_TITLE = 'Objective tracker';
const DEFAULT_BODY = "It's 2pm. Anything to add as evidence today?";

function safeUrl(url: unknown): string {
  return typeof url === 'string' && url.startsWith('/') && !url.startsWith('//')
    ? url
    : '/reminder';
}

// Every push MUST show a notification (userVisibleOnly), so fall back to defaults on bad data.
self.addEventListener('push', (event) => {
  const payload = parsePayload(event.data);
  event.waitUntil(
    self.registration.showNotification(payload.title || DEFAULT_TITLE, {
      body: payload.body || DEFAULT_BODY,
      tag: payload.tag || 'daily-reminder',
      icon: '/icons/icon-192.png',
      badge: '/icons/badge-72.png',
      data: { url: safeUrl(payload.url) },
    }),
  );
});

// Focus an open app window and navigate it, otherwise open /reminder (FR-021).
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = safeUrl((event.notification.data as { url?: string } | null)?.url);
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const existing = windows.find((w) => new URL(w.url).origin === self.location.origin);
      if (existing) {
        await existing.focus();
        if ('navigate' in existing) await existing.navigate(url).catch(() => undefined);
        return;
      }
      await self.clients.openWindow(url);
    })(),
  );
});

// Re-subscribe with the same key. The SW has no access to the signed-in session, so it does not write
// to the database; the app's resync() uploads the new subscription next time it opens.
self.addEventListener('pushsubscriptionchange', (event) => {
  const change = event as PushSubscriptionChangeEvent;
  const key = change.oldSubscription?.options.applicationServerKey;
  if (!key) return;
  change.waitUntil(
    self.registration.pushManager
      .subscribe({ userVisibleOnly: true, applicationServerKey: key })
      .then(() => undefined),
  );
});
