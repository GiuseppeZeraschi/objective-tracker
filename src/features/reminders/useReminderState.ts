import { londonParts } from '@/lib/londonTime';
import { useReminderSettings } from './hooks';
import { deriveReminderState } from './state';
import { usePushSubscription } from './usePushSubscription';

/** This device's effective reminder state (FR-023). */
export function useReminderState() {
  const push = usePushSubscription();
  const settings = useReminderSettings();
  const state = deriveReminderState({
    supported: push.supported,
    permission: push.permission,
    hasSubscription: !!push.subscription,
    settings: settings.data,
    londonDate: londonParts(new Date()).date,
  });
  return { state, push, settings, loading: push.loading || settings.isLoading };
}
