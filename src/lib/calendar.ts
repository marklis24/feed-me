import { isHandedIn } from './mood';
import type { Task } from './types';

/**
 * One task per course: the one that matters now.
 * - The nearest task whose deadline hasn't passed and that isn't handed in yet.
 * - Otherwise, the course's most recent task, so its baby shows how it ended (asleep, raging, or sad).
 */
export function currentPerCourse(tasks: Task[], now: number): Task[] {
  const byCourse = new Map<number, Task[]>();
  for (const t of tasks) {
    const list = byCourse.get(t.courseId) ?? [];
    list.push(t);
    byCourse.set(t.courseId, list);
  }
  const out: Task[] = [];
  for (const list of byCourse.values()) {
    const upcoming = list
      .filter((t) => !isHandedIn(t) && t.status !== 'closed' && t.dueAt > now)
      .sort((a, b) => a.dueAt - b.dueAt);
    if (upcoming.length) {
      out.push(upcoming[0]);
      continue;
    }
    out.push([...list].sort((a, b) => b.dueAt - a.dueAt)[0]);
  }
  return out.sort((a, b) => a.dueAt - b.dueAt);
}

/** Local-date key, e.g. "2026-12-16". */
export function dayKey(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export interface CalendarDay {
  key: string;
  date: number; // day of month
  ms: number; // local midnight
  inMonth: boolean;
}

/** Weeks of the month, Sunday first (the Israeli week), padded with days from the neighbouring months. */
export function monthGrid(year: number, month: number): CalendarDay[][] {
  const first = new Date(year, month, 1);
  const start = new Date(year, month, 1 - first.getDay());
  const weeks: CalendarDay[][] = [];
  const cursor = new Date(start);
  do {
    const week: CalendarDay[] = [];
    for (let i = 0; i < 7; i++) {
      week.push({
        key: dayKey(cursor.getTime()),
        date: cursor.getDate(),
        ms: cursor.getTime(),
        inMonth: cursor.getMonth() === month,
      });
      cursor.setDate(cursor.getDate() + 1);
    }
    weeks.push(week);
  } while (cursor.getMonth() === month);
  return weeks;
}

export function tasksByDay(tasks: Task[]): Map<string, Task[]> {
  const map = new Map<string, Task[]>();
  for (const t of tasks) {
    const k = dayKey(t.dueAt);
    const list = map.get(k) ?? [];
    list.push(t);
    map.set(k, list);
  }
  return map;
}

export const WEEKDAYS = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
export const MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
