// POST /functions/v1/send-test-reminder — called from Settings by the signed-in user (verify_jwt = true).
import { adminClient, supabaseStore } from '../_shared/admin.ts';
import { createPushSender } from '../_shared/webpush.ts';
import { handleSendTestReminder } from './handler.ts';

const env = (name: string) => {
  const v = Deno.env.get(name);
  if (!v) throw new Error(`Missing secret ${name}`);
  return v;
};

const db = adminClient();
const store = supabaseStore(db);
const sender = createPushSender({
  VAPID_PUBLIC_KEY: env('VAPID_PUBLIC_KEY'),
  VAPID_PRIVATE_KEY: env('VAPID_PRIVATE_KEY'),
  VAPID_SUBJECT: env('VAPID_SUBJECT'),
});

Deno.serve(async (req) =>
  handleSendTestReminder(req, {
    getUserId: async (jwt) => {
      const { data, error } = await db.auth.getUser(jwt);
      return error ? null : (data.user?.id ?? null);
    },
    store,
    send: await sender,
  }),
);
