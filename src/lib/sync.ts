import { fetchTasks, mergeWithPrevious, MoodleClient } from './moodle';
import { rescheduleReminders } from './notifications';
import { loadSettings, loadSnapshot, loadToken, saveSnapshot } from './storage';
import type { Snapshot } from './types';

/** Fetches fresh tasks, stores them for offline use and refreshes reminders. Throws MoodleError. */
export async function syncNow(token?: string): Promise<Snapshot> {
  const key = token ?? (await loadToken());
  if (!key) throw new Error('no token');
  const now = Date.now();
  const [fresh, previous] = await Promise.all([fetchTasks(new MoodleClient(key), now), loadSnapshot()]);
  const snapshot: Snapshot = { tasks: mergeWithPrevious(fresh, previous?.tasks ?? [], now), syncedAt: now };
  await saveSnapshot(snapshot);
  await rescheduleReminders(snapshot.tasks, await loadSettings());
  return snapshot;
}
