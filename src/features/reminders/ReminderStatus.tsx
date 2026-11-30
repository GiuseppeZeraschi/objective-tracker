import { Badge } from '@/components/ui/Badge';
import { formatDate } from '@/lib/dates';
import type { ReminderState } from './state';

const config: Record<
  ReminderState,
  { label: string; tone: 'green' | 'amber' | 'neutral' | 'red' }
> = {
  active: { label: 'Active', tone: 'green' },
  paused: { label: 'Paused', tone: 'amber' },
  off: { label: 'Off on this device', tone: 'neutral' },
  blocked: { label: 'Blocked', tone: 'red' },
  unsupported: { label: 'Not supported', tone: 'neutral' },
};

/** Badge + one-line explanation for each reminder state (FR-023). */
export function ReminderStatus({
  state,
  pausedUntil,
  compact,
}: {
  state: ReminderState;
  pausedUntil?: string | null;
  compact?: boolean;
}) {
  const { label, tone } = config[state];
  return (
    <div className="flex flex-col gap-1" role="status">
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium text-gray-800">Reminders:</span>
        <Badge tone={tone}>{label}</Badge>
      </div>
      {!compact && (
        <p className="text-sm text-gray-700">
          {state === 'active' && 'This device gets a reminder at 2pm UK time, Monday to Friday.'}
          {state === 'paused' &&
            (pausedUntil
              ? `Paused on all devices until ${formatDate(pausedUntil)}. Reminders resume the day after.`
              : 'Paused on all devices until you resume them.')}
          {state === 'off' && 'This device is not registered for reminders.'}
          {state === 'blocked' && (
            <>
              Notifications are blocked for this site. In Chrome, tap the icon to the left of the
              address, then <strong>Site settings → Notifications → Allow</strong>, and reload this
              page.
            </>
          )}
          {state === 'unsupported' &&
            'This browser cannot receive push notifications. Use Chrome on your Android phone.'}
        </p>
      )}
    </div>
  );
}
