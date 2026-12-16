import { isHandedIn } from './mood';
import type { Task } from './types';

/** The deadline has passed: shown in faded colours. */
export function isPast(task: Task, now: number): boolean {
  return task.dueAt <= now;
}

/**
 * Per course, at most two tasks:
 * - the current one: the nearest upcoming task not handed in yet, or else the nearest upcoming task at all
 *   (handed in early, so its baby sleeps);
 * - the previous one: the latest task whose deadline already passed, so you see how it ended.
 */
export function tasksToShow(tasks: Task[], now: number): Task[] {
  const byCourse = new Map<number, Task[]>();
  for (const t of tasks) {
    const list = byCourse.get(t.courseId) ?? [];
    list.push(t);
    byCourse.set(t.courseId, list);
  }
  const out: Task[] = [];
  for (const list of byCourse.values()) {
    const upcoming = list.filter((t) => !isPast(t, now)).sort((a, b) => a.dueAt - b.dueAt);
    const current = upcoming.find((t) => !isHandedIn(t) && t.status !== 'closed') ?? upcoming[0];
    const previous = list.filter((t) => isPast(t, now)).sort((a, b) => b.dueAt - a.dueAt)[0];
    if (current) out.push(current);
    if (previous) out.push(previous);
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
