import { currentPerCourse, dayKey, monthGrid, tasksByDay } from './calendar';
import type { Task } from './types';

const H = 3600_000;
const NOW = new Date(2026, 11, 16, 12).getTime();
const t = (key: string, courseId: number, hours: number, status: Task['status'] = 'notsubmitted'): Task => ({
  key,
  kind: 'assign',
  name: key,
  courseId,
  courseName: `c${courseId}`,
  dueAt: NOW + hours * H,
  cutoffAt: null,
  status,
  url: '',
});

describe('currentPerCourse', () => {
  it('picks the nearest upcoming unsubmitted task of each course', () => {
    const tasks = [
      t('old-graded', 1, -200, 'graded'),
      t('past-missed', 1, -48),
      t('next', 1, 30),
      t('after', 1, 200),
      t('submitted-early', 2, 50, 'submitted'),
      t('next2', 2, 120),
    ];
    expect(currentPerCourse(tasks, NOW).map((x) => x.key)).toEqual(['next', 'next2']);
  });

  it('falls back to the latest task when nothing is upcoming', () => {
    const tasks = [t('a', 3, -100, 'graded'), t('b', 3, -10, 'submitted'), t('c', 3, 40, 'submitted')];
    expect(currentPerCourse(tasks, NOW).map((x) => x.key)).toEqual(['c']);
  });
});

describe('monthGrid', () => {
  it('lays December 2026 out in Sunday-first weeks', () => {
    const weeks = monthGrid(2026, 11);
    // 1 Dec 2026 is a Tuesday: the first row starts on Sunday 29 Nov.
    expect(weeks[0].map((d) => d.date)).toEqual([29, 30, 1, 2, 3, 4, 5]);
    expect(weeks[0][0].inMonth).toBe(false);
    expect(weeks.at(-1)!.map((d) => d.date)).toEqual([27, 28, 29, 30, 31, 1, 2]);
    expect(weeks.length).toBe(5);
  });
});

describe('tasksByDay', () => {
  it('groups by local date', () => {
    const map = tasksByDay([t('a', 1, 2), t('b', 2, 3), t('c', 1, 30)]);
    expect(map.get(dayKey(NOW))!.map((x) => x.key)).toEqual(['a', 'b']);
    expect(map.get(dayKey(NOW + 30 * H))!.map((x) => x.key)).toEqual(['c']);
  });
});
