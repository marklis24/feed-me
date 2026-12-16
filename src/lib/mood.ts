import type { Mood, Task } from './types';

const HOUR = 3600_000;
const DAY = 24 * HOUR;

export function isHandedIn(task: Task): boolean {
  return task.status === 'submitted' || task.status === 'graded' || task.status === 'done';
}

export function canStillSubmit(task: Task, now: number): boolean {
  if (task.status === 'closed') return false;
  return task.cutoffAt === null || task.cutoffAt > now;
}

/** How hungry the baby is. Thresholds are fixed hours so students can learn them. */
export function moodOf(task: Task, now: number): Mood {
  if (isHandedIn(task)) return 'asleep';
  const left = task.dueAt - now;
  if (left <= 0) return canStillSubmit(task, now) ? 'rage' : 'sad';
  if (left < 3 * HOUR) return 'tantrum';
  if (left < DAY) return 'crying';
  if (left < 3 * DAY) return 'hungry';
  if (left < 7 * DAY) return 'peckish';
  return 'playing';
}

const URGENCY: Record<Mood, number> = {
  rage: 7,
  tantrum: 6,
  crying: 5,
  hungry: 4,
  peckish: 3,
  playing: 2,
  sad: 1,
  asleep: 0,
};

/**
 * The header baby: the most urgent upcoming task, or asleep when nothing upcoming is pending.
 * Tasks whose deadline passed are history and never drive it, even if they can still be handed in late.
 */
export function headerMood(tasks: Task[], now: number): Mood {
  let best: Mood = 'asleep';
  for (const t of tasks) {
    if (t.dueAt <= now) continue;
    const m = moodOf(t, now);
    if (URGENCY[m] > URGENCY[best]) best = m;
  }
  return best;
}

export type GroupId = 'overdue' | 'today' | 'week' | 'later' | 'handedIn';

export const GROUP_TITLES: Record<GroupId, string> = {
  overdue: 'באיחור',
  today: 'היום',
  week: 'השבוע',
  later: 'בהמשך',
  handedIn: 'הוגש',
};

function endOfLocalDay(now: number): number {
  const d = new Date(now);
  d.setHours(23, 59, 59, 999);
  return d.getTime();
}

export function groupOf(task: Task, now: number): GroupId {
  if (isHandedIn(task)) return 'handedIn';
  if (task.dueAt <= now) return 'overdue';
  if (task.dueAt <= endOfLocalDay(now)) return 'today';
  if (task.dueAt - now <= 7 * DAY) return 'week';
  return 'later';
}

export function groupTasks(tasks: Task[], now: number): { id: GroupId; title: string; tasks: Task[] }[] {
  const order: GroupId[] = ['overdue', 'today', 'week', 'later', 'handedIn'];
  const buckets = new Map<GroupId, Task[]>(order.map((g) => [g, []]));
  for (const t of tasks) buckets.get(groupOf(t, now))!.push(t);
  for (const [id, list] of buckets) {
    // Pending groups: soonest first, still-submittable before missed. Handed in: most recent first.
    list.sort((a, b) =>
      id === 'handedIn'
        ? b.dueAt - a.dueAt
        : Number(canStillSubmit(b, now)) - Number(canStillSubmit(a, now)) || a.dueAt - b.dueAt,
    );
  }
  return order
    .map((id) => ({ id, title: GROUP_TITLES[id], tasks: buckets.get(id)! }))
    .filter((g) => g.tasks.length > 0);
}

/** "עוד 3 ימים", "עוד 5 שעות", "לפני יומיים". */
export function timeLeftLabel(dueAt: number, now: number): string {
  const diff = dueAt - now;
  const abs = Math.abs(diff);
  let amount: string;
  if (abs < HOUR) {
    const m = Math.max(1, Math.round(abs / 60_000));
    amount = m === 1 ? 'דקה' : `${m} דקות`;
  } else if (abs < DAY) {
    const h = Math.round(abs / HOUR);
    amount = h === 1 ? 'שעה' : h === 2 ? 'שעתיים' : `${h} שעות`;
  } else {
    const d = Math.round(abs / DAY);
    amount = d === 1 ? 'יום' : d === 2 ? 'יומיים' : `${d} ימים`;
  }
  return diff >= 0 ? `עוד ${amount}` : `לפני ${amount}`;
}

export const MOOD_LABELS: Record<Mood, string> = {
  playing: 'רגוע ומשחק',
  peckish: 'מתחיל להיות רעב',
  hungry: 'רעב ומייבב',
  crying: 'בוכה ועצבני',
  tantrum: 'התקף זעם!',
  rage: 'זועם! עוד אפשר להגיש',
  asleep: 'ישן שבע',
  sad: 'עצוב, פספסנו',
};
