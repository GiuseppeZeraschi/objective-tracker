# Contract: Push Payload and Service Worker

This is the JSON body that the Edge Functions encrypt and send through Web Push. The service worker in `src/sw.ts` reads it.

```json
{
  "title": "Objective tracker",
  "body": "It's 2pm. Anything to add as evidence today?",
  "tag": "daily-reminder",
  "url": "/reminder",
  "data": { "test": false, "runDate": "2026-12-01" }
}
```

| Field | Required | Meaning |
|---|---|---|
| title | yes | Notification title |
| body | yes | Notification body text |
| tag | yes | Use `daily-reminder` for the daily reminder and `test-reminder` for a test. A notification with the same tag replaces the previous one, so reminders don't stack on screen |
| url | yes | Path within the app to open when the notification is tapped. It must start with `/`. Always `/reminder`, the phone-friendly reminder screen (FR-021) |
| data.test | no | `true` for a test reminder. The body text changes to "Test reminder: notifications are working" |
| data.runDate | no | The London date of the run, for diagnostics |

## Service worker behaviour

- **`push`**: parse `event.data.json()`. If parsing fails, use the default title and body. Call `self.registration.showNotification(title, { body, tag, icon: '/icons/icon-192.png', badge: '/icons/badge-72.png', data: { url } })` inside `event.waitUntil`.
  - Chrome requires a notification to be shown for every push (`userVisibleOnly`). If none is shown, Chrome displays a generic "site updated in the background" notice instead. The service worker must never receive a push silently.
- **`notificationclick`**: close the notification. Then:
  - If an app window is already open, focus it and `navigate(url)`.
  - Otherwise, call `clients.openWindow(url)`. This covers FR-021.
- **`pushsubscriptionchange`**: re-subscribe with `event.oldSubscription.options.applicationServerKey`. The service worker does **not** write to the database, because it has no access to the signed-in session. The new subscription reaches `push_subscriptions` the next time the app opens, through the resync in step 5 below. Reminders can be missed until then, but this event is rare.

## Client subscription flow (Settings → Reminders)

This is done once, on the Android phone in Chrome, after signing in.

1. The user taps "Enable reminders". This must be a user gesture.
2. `Notification.requestPermission()`. If the result is `denied`, the state becomes **blocked** and the app shows instructions for re-enabling notifications (Chrome → Site settings → Notifications).
3. `registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: VAPID_PUBLIC_KEY })`
4. Upsert `{ endpoint, p256dh, auth, device_label }` into `push_subscriptions`, matching on `endpoint`.
5. On every app start: if `pushManager.getSubscription()` returns a subscription, upsert it again to keep the server in sync. If the server has a row for this endpoint but the browser has no subscription, delete the row.
6. On the laptop, the Settings screen shows the registered devices and reminder status, and can pause, resume or send a test reminder. The "Enable reminders" button is also offered there, but the expected set-up is on the phone. If the browser doesn't support push, the button is hidden and a message explains why.
