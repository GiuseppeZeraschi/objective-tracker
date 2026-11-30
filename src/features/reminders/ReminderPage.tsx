import { Link } from 'react-router';
import { Spinner } from '@/components/ui/Spinner';
import { ReminderStatus } from './ReminderStatus';
import { useReminderState } from './useReminderState';

/** Phone landing screen opened by tapping a reminder (FR-021). Fits a 360 px wide screen. */
export function ReminderPage() {
  const { state, settings, loading } = useReminderState();
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 py-6 text-center">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">Time to add today's evidence</h1>
        <p className="text-gray-700">
          Open the objective tracker on your laptop and add any links, screenshots or notes from
          today.
        </p>
      </div>
      <div className="mx-auto rounded-lg border border-gray-200 bg-white p-4 text-left">
        {loading ? (
          <Spinner />
        ) : (
          <ReminderStatus state={state} pausedUntil={settings.data?.paused_until} compact />
        )}
      </div>
      <Link
        to="/settings"
        className="mx-auto inline-flex min-h-11 items-center text-accent-600 underline"
      >
        Reminder settings
      </Link>
    </div>
  );
}
