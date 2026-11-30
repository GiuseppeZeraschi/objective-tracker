import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { describeDbError, supabase } from '@/lib/supabase';
import type { Tables } from '@/lib/database.types';
import { useAuth } from '@/app/AuthProvider';

export type ReminderSettings = Tables<'reminder_settings'>;
export type Device = Tables<'push_subscriptions'>;

export const reminderKeys = {
  settings: ['reminder_settings'] as const,
  devices: ['push_subscriptions'] as const,
};

/** The user's reminder settings row, created with defaults if missing. */
export function useReminderSettings() {
  const { user } = useAuth();
  return useQuery({
    queryKey: reminderKeys.settings,
    enabled: !!user,
    queryFn: async (): Promise<ReminderSettings> => {
      const { data, error } = await supabase.from('reminder_settings').select('*').maybeSingle();
      if (error) throw new Error(describeDbError(error));
      if (data) return data;
      const created = await supabase
        .from('reminder_settings')
        .upsert({}, { onConflict: 'user_id' })
        .select()
        .single();
      if (created.error) throw new Error(describeDbError(created.error));
      return created.data;
    },
  });
}

function useSaveSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (patch: { paused: boolean; paused_until: string | null }) => {
      const { data, error } = await supabase
        .from('reminder_settings')
        .upsert(patch, { onConflict: 'user_id' })
        .select()
        .single();
      if (error) throw new Error(describeDbError(error));
      return data;
    },
    onSuccess: (data) => qc.setQueryData(reminderKeys.settings, data),
  });
}

/** Pause reminders on all devices, optionally until a date (FR-020). */
export function usePauseReminders() {
  const save = useSaveSettings();
  return {
    ...save,
    mutateAsync: (pausedUntil: string | null) =>
      save.mutateAsync({ paused: true, paused_until: pausedUntil }),
  };
}

export function useResumeReminders() {
  const save = useSaveSettings();
  return { ...save, mutateAsync: () => save.mutateAsync({ paused: false, paused_until: null }) };
}

export function useDevices() {
  const { user } = useAuth();
  return useQuery({
    queryKey: reminderKeys.devices,
    enabled: !!user,
    queryFn: async (): Promise<Device[]> => {
      const { data, error } = await supabase
        .from('push_subscriptions')
        .select('*')
        .order('created_at', { ascending: true });
      if (error) throw new Error(describeDbError(error));
      return data;
    },
  });
}

export function useRemoveDevice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('push_subscriptions').delete().eq('id', id);
      if (error) throw new Error(describeDbError(error));
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: reminderKeys.devices }),
  });
}

/** FR-022: sends a test reminder to all of the user's devices (or one endpoint). */
export function useSendTestReminder() {
  return useMutation({
    mutationFn: async (endpoint?: string) => {
      const { data, error } = await supabase.functions.invoke<{ sent: number; failed: number }>(
        'send-test-reminder',
        {
          body: endpoint ? { endpoint } : {},
        },
      );
      if (error) {
        if (error instanceof FunctionsHttpError) {
          const body = await error.context.json().catch(() => null);
          if (body?.error === 'no-subscription')
            throw new Error('Enable reminders on your phone first.');
        }
        throw new Error('Could not send the test reminder.');
      }
      return data!;
    },
  });
}
