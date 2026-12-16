import { tasksToShow, dayKey, monthGrid, tasksByDay } from './calendar';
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

describe('tasksToShow', () => {
  it('shows the next unsubmitted task and the one right before it', () => {
    const tasks = [
      t('old-graded', 1, -200, 'graded'),
      t('last-week', 1, -48),
      t('next', 1, 30),
      t('after', 1, 200),
      t('submitted-early', 2, 50, 'submitted'),
      t('next2', 2, 120),
    ];
    expect(tasksToShow(tasks, NOW).map((x) => x.key)).toEqual(['last-week', 'next', 'next2']);
  });

  it('uses an early hand-in as current when nothing else is upcoming', () => {
    const tasks = [t('a', 3, -100, 'graded'), t('b', 3, -10, 'submitted'), t('c', 3, 40, 'submitted')];
    expect(tasksToShow(tasks, NOW).map((x) => x.key)).toEqual(['b', 'c']);
  });

  it('shows only the last past task when the course is over', () => {
    expect(tasksToShow([t('a', 4, -100), t('b', 4, -10, 'submitted')], NOW).map((x) => x.key)).toEqual(['b']);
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
