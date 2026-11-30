// POST /functions/v1/send-reminders — called by pg_cron at 13:00 and 14:00 UTC Mon–Fri.
import { adminClient, supabaseStore } from '../_shared/admin.ts';
import { createPushSender } from '../_shared/webpush.ts';
import { handleSendReminders } from './handler.ts';

const env = (name: string) => {
  const v = Deno.env.get(name);
  if (!v) throw new Error(`Missing secret ${name}`);
  return v;
};

const sender = createPushSender({
  VAPID_PUBLIC_KEY: env('VAPID_PUBLIC_KEY'),
  VAPID_PRIVATE_KEY: env('VAPID_PRIVATE_KEY'),
  VAPID_SUBJECT: env('VAPID_SUBJECT'),
});
const store = supabaseStore(adminClient());

Deno.serve(async (req) =>
  handleSendReminders(req, {
    now: () => new Date(),
    cronSecret: env('CRON_SECRET'),
    store,
    send: await sender,
  }),
);
