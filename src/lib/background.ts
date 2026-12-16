import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { syncNow } from './sync';

const TASK = 'feed-me-sync';

// Must run at module load, outside any component, so Android can wake the app for it.
if (Platform.OS !== 'web') {
  TaskManager.defineTask(TASK, async () => {
    try {
      await syncNow();
      return BackgroundTask.BackgroundTaskResult.Success;
    } catch {
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  });
}

/** Asks the OS to sync every few hours. The OS decides the exact timing. */
export async function registerBackgroundSync(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    if (!(await TaskManager.isTaskRegisteredAsync(TASK))) {
      await BackgroundTask.registerTaskAsync(TASK, { minimumInterval: 3 * 60 });
    }
  } catch {
    // Not available (e.g. Expo Go): the app still syncs on open and pull-to-refresh.
  }
}
