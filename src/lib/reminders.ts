import { isHandedIn } from './mood';
import type { Settings, Task } from './types';

export interface Reminder {
  at: number;
  title: string;
  body: string;
  taskKey: string;
}

function hoursText(h: number): string {
  if (h === 1) return 'שעה';
  if (h === 2) return 'שעתיים';
  if (h === 24) return 'יום';
  if (h === 48) return 'יומיים';
  return h % 24 === 0 ? `${h / 24} ימים` : `${h} שעות`;
}

/** The baby speaks: louder the closer the deadline. */
function line(task: Task, hours: number): { title: string; body: string } {
  const who = `התינוק של ${task.courseName}`;
  if (hours <= 3) return { title: `😡 ${who} בהתקף זעם!`, body: `נשארו ${hoursText(hours)} ל"${task.name}". תאכיל אותו!` };
  if (hours <= 24) return { title: `😭 ${who} בוכה`, body: `נשאר ${hoursText(hours)} ל"${task.name}".` };
  return { title: `🍼 ${who} רעב`, body: `נשארו ${hoursText(hours)} ל"${task.name}".` };
}

/** Pure: which reminders to schedule for these tasks. Kept apart from expo-notifications so it can be tested. */
export function planReminders(tasks: Task[], settings: Settings, now: number): Reminder[] {
  if (!settings.remindersEnabled) return [];
  const out: Reminder[] = [];
  for (const t of tasks) {
    if (isHandedIn(t) || t.status === 'closed') continue;
    if (settings.hiddenTasks.includes(t.key) || settings.hiddenCourses.includes(t.courseId)) continue;
    for (const h of settings.reminderHours) {
      const at = t.dueAt - h * 3600_000;
      if (at > now) out.push({ at, taskKey: t.key, ...line(t, h) });
    }
  }
  // Android caps pending alarms per app; the nearest ones matter most.
  return out.sort((a, b) => a.at - b.at).slice(0, 50);
}
