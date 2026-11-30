import { useCallback, useEffect, useState } from 'react';
import { describeDbError, supabase } from '@/lib/supabase';
import { deviceLabelFrom } from './state';

const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;
const LAST_ENDPOINT_KEY = 'objective-tracker:push-endpoint';

export function pushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function rememberEndpoint(endpoint: string | null) {
  try {
    if (endpoint) localStorage.setItem(LAST_ENDPOINT_KEY, endpoint);
    else localStorage.removeItem(LAST_ENDPOINT_KEY);
  } catch {
    // storage unavailable (private mode) – resync just can't clean up stale rows
  }
}

function lastEndpoint(): string | null {
  try {
    return localStorage.getItem(LAST_ENDPOINT_KEY);
  } catch {
    return null;
  }
}

async function saveSubscription(sub: PushSubscription) {
  const json = sub.toJSON();
  const { error } = await supabase.from('push_subscriptions').upsert(
    {
      endpoint: sub.endpoint,
      p256dh: json.keys?.p256dh ?? '',
      auth: json.keys?.auth ?? '',
      device_label: deviceLabelFrom(navigator.userAgent),
    },
    { onConflict: 'endpoint' },
  );
  if (error) throw new Error(describeDbError(error));
  rememberEndpoint(sub.endpoint);
}

async function currentSubscription(): Promise<PushSubscription | null> {
  if (!pushSupported()) return null;
  const reg = await navigator.serviceWorker.ready;
  return reg.pushManager.getSubscription();
}

/**
 * This device's push subscription — contracts/push-payload.md "Client subscription flow".
 * enable() must be called from a click handler (user gesture).
 */
export function usePushSubscription() {
  const supported = pushSupported();
  const [permission, setPermission] = useState<NotificationPermission | 'unknown'>(
    supported ? Notification.permission : 'unknown',
  );
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);
  const [loading, setLoading] = useState(supported);

  const refresh = useCallback(async () => {
    if (!supported) return;
    setPermission(Notification.permission);
    setSubscription(await currentSubscription());
    setLoading(false);
  }, [supported]);

  useEffect(() => {
    if (!supported) return;
    let cancelled = false;
    currentSubscription().then(
      (sub) => {
        if (cancelled) return;
        setSubscription(sub);
        setLoading(false);
      },
      () => !cancelled && setLoading(false),
    );
    return () => {
      cancelled = true;
    };
  }, [supported]);

  const enable = useCallback(async () => {
    if (!supported) throw new Error('This browser does not support push notifications.');
    if (!VAPID_PUBLIC_KEY) throw new Error('VITE_VAPID_PUBLIC_KEY is not configured.');
    const result = await Notification.requestPermission();
    setPermission(result);
    if (result !== 'granted') return null;
    const reg = await navigator.serviceWorker.ready;
    const sub =
      (await reg.pushManager.getSubscription()) ??
      (await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      }));
    await saveSubscription(sub);
    setSubscription(sub);
    return sub;
  }, [supported]);

  const disable = useCallback(async () => {
    const sub = await currentSubscription();
    if (sub) {
      const { error } = await supabase
        .from('push_subscriptions')
        .delete()
        .eq('endpoint', sub.endpoint);
      if (error) throw new Error(describeDbError(error));
      await sub.unsubscribe();
    }
    rememberEndpoint(null);
    setSubscription(null);
  }, []);

  return { supported, permission, subscription, loading, enable, disable, refresh };
}

/**
 * Run once after sign-in (step 5 of the client flow): re-upload this device's subscription so the server
 * stays in sync (e.g. after pushsubscriptionchange), and remove the row for an endpoint this browser no
 * longer has.
 */
export async function resyncPushSubscription(): Promise<void> {
  if (!pushSupported()) return;
  const sub = await currentSubscription();
  const previous = lastEndpoint();
  if (sub) {
    if (previous && previous !== sub.endpoint) {
      await supabase.from('push_subscriptions').delete().eq('endpoint', previous);
    }
    await saveSubscription(sub);
  } else if (previous) {
    await supabase.from('push_subscriptions').delete().eq('endpoint', previous);
    rememberEndpoint(null);
  }
}
