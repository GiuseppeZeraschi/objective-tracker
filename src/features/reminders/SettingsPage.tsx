import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Field } from '@/components/ui/Field';
import { Spinner } from '@/components/ui/Spinner';
import { TextInput } from '@/components/ui/TextInput';
import { useToast } from '@/components/ui/Toast';
import { formatDateTime, todayIso } from '@/lib/dates';
import { useQueryClient } from '@tanstack/react-query';
import {
  reminderKeys,
  useDevices,
  usePauseReminders,
  useRemoveDevice,
  useResumeReminders,
  useSendTestReminder,
  type Device,
} from './hooks';
import { ReminderStatus } from './ReminderStatus';
import { useReminderState } from './useReminderState';

/**
 * Reminder settings (FR-017, FR-020, FR-022, FR-023). Works at phone width: this is where the
 * one-off set-up happens on the Android phone.
 */
export function SettingsPage() {
  const { state, push, settings, loading } = useReminderState();
  const devices = useDevices();
  const pause = usePauseReminders();
  const resume = useResumeReminders();
  const test = useSendTestReminder();
  const removeDevice = useRemoveDevice();
  const qc = useQueryClient();
  const toast = useToast();
  const [pausedUntil, setPausedUntil] = useState('');
  const [enabling, setEnabling] = useState(false);
  const [deviceToRemove, setDeviceToRemove] = useState<Device | null>(null);

  if (loading) return <Spinner />;

  const thisEndpoint = push.subscription?.endpoint;
  const paused = settings.data?.paused ?? false;

  const onEnable = async () => {
    setEnabling(true);
    try {
      const sub = await push.enable();
      if (sub) toast.success('Reminders enabled on this device');
      else toast.error('Notification permission was not granted.');
      await qc.invalidateQueries({ queryKey: reminderKeys.devices });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setEnabling(false);
    }
  };

  const onDisable = async () => {
    try {
      await push.disable();
      toast.success('Reminders turned off on this device');
      await qc.invalidateQueries({ queryKey: reminderKeys.devices });
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <h1 className="text-2xl font-semibold">Reminders</h1>

      <section className="flex flex-col gap-4 rounded-lg border border-gray-200 bg-white p-4">
        <ReminderStatus state={state} pausedUntil={settings.data?.paused_until} />
        <div className="flex flex-wrap gap-2">
          {push.supported && !push.subscription && state !== 'blocked' && (
            <Button onClick={onEnable} busy={enabling}>
              Enable reminders on this device
            </Button>
          )}
          {push.subscription && (
            <Button variant="secondary" onClick={onDisable}>
              Turn off on this device
            </Button>
          )}
          <Button
            variant="secondary"
            busy={test.isPending}
            onClick={() =>
              test.mutate(undefined, {
                onSuccess: (r) =>
                  toast.success(
                    r.sent > 0
                      ? `Test reminder sent to ${r.sent} device${r.sent === 1 ? '' : 's'}`
                      : 'Test reminder could not be delivered',
                  ),
                onError: (e) => toast.error(e.message),
              })
            }
          >
            Send test reminder
          </Button>
        </div>
      </section>

      <section
        className="flex flex-col gap-3 rounded-lg border border-gray-200 bg-white p-4"
        aria-labelledby="pause-heading"
      >
        <h2 id="pause-heading" className="font-semibold">
          Pause for leave
        </h2>
        <p className="text-sm text-gray-700">Pausing applies to all of your devices.</p>
        {paused ? (
          <div>
            <Button
              busy={resume.isPending}
              onClick={() =>
                resume.mutateAsync().then(
                  () => toast.success('Reminders resumed'),
                  (e: Error) => toast.error(e.message),
                )
              }
            >
              Resume reminders
            </Button>
          </div>
        ) : (
          <form
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
            onSubmit={(e) => {
              e.preventDefault();
              pause.mutateAsync(pausedUntil || null).then(
                () =>
                  toast.success(
                    pausedUntil ? 'Reminders paused' : 'Reminders paused until you resume them',
                  ),
                (err: Error) => toast.error(err.message),
              );
            }}
          >
            <Field
              label="Resume after"
              optional
              hint="Leave blank to pause until you resume manually."
            >
              <TextInput
                type="date"
                min={todayIso()}
                value={pausedUntil}
                onChange={(e) => setPausedUntil(e.target.value)}
              />
            </Field>
            <Button type="submit" variant="secondary" busy={pause.isPending}>
              Pause reminders
            </Button>
          </form>
        )}
      </section>

      <section
        className="flex flex-col gap-3 rounded-lg border border-gray-200 bg-white p-4"
        aria-labelledby="devices-heading"
      >
        <h2 id="devices-heading" className="font-semibold">
          Registered devices
        </h2>
        {devices.isLoading ? (
          <Spinner />
        ) : (devices.data ?? []).length === 0 ? (
          <p className="text-sm text-gray-700">
            No devices yet. Open this page in Chrome on your Android phone and enable reminders.
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-gray-200">
            {devices.data!.map((d) => (
              <li key={d.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="font-medium">
                    {d.device_label ?? 'Device'}
                    {d.endpoint === thisEndpoint && (
                      <span className="ml-2 text-xs text-gray-600">(this device)</span>
                    )}
                  </p>
                  <p className="text-xs text-gray-600">
                    Added {formatDateTime(d.created_at)}
                    {d.last_success_at && ` · last reminder ${formatDateTime(d.last_success_at)}`}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  className="text-red-700"
                  onClick={() => setDeviceToRemove(d)}
                  aria-label={`Remove ${d.device_label ?? 'device'}`}
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        className="flex flex-col gap-2 rounded-lg border border-gray-200 bg-white p-4 text-sm text-gray-700"
        aria-labelledby="android-heading"
      >
        <h2 id="android-heading" className="font-semibold text-gray-900">
          Android tips
        </h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Make sure notifications are allowed for Chrome (Android Settings → Apps → Chrome →
            Notifications).
          </li>
          <li>
            If reminders arrive late, set Chrome's battery usage to “Unrestricted” (Android Settings
            → Apps → Chrome → Battery).
          </li>
          <li>
            Optional: Chrome menu → Add to Home screen, for an app icon. Reminders work without it.
          </li>
        </ul>
      </section>

      <ConfirmDialog
        open={!!deviceToRemove}
        title="Remove this device?"
        confirmLabel="Remove"
        destructive
        busy={removeDevice.isPending}
        onCancel={() => setDeviceToRemove(null)}
        onConfirm={async () => {
          if (!deviceToRemove) return;
          try {
            if (deviceToRemove.endpoint === thisEndpoint) await push.disable();
            else await removeDevice.mutateAsync(deviceToRemove.id);
            await qc.invalidateQueries({ queryKey: reminderKeys.devices });
            toast.success('Device removed');
          } catch (e) {
            toast.error((e as Error).message);
          } finally {
            setDeviceToRemove(null);
          }
        }}
      >
        {deviceToRemove?.device_label ?? 'This device'} will stop receiving reminders.
      </ConfirmDialog>
    </div>
  );
}
