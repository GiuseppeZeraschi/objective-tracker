// Push payload — specs/001-objective-tracker/contracts/push-payload.md

export interface ReminderPayload {
  title: string;
  body: string;
  tag: 'daily-reminder' | 'test-reminder';
  url: string;
  data: { test: boolean; runDate?: string };
}

export function buildReminderPayload({ test, runDate }: { test: boolean; runDate?: string }): ReminderPayload {
  return {
    title: 'Objective tracker',
    body: test ? 'Test reminder: notifications are working' : "It's 2pm. Anything to add as evidence today?",
    tag: test ? 'test-reminder' : 'daily-reminder',
    url: '/reminder',
    data: runDate ? { test, runDate } : { test },
  };
}
