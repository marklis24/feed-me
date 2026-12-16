import { groupTasks, headerMood, moodOf, timeLeftLabel } from './mood';
import type { Task } from './types';

const H = 3600_000;
const NOW = new Date('2026-12-16T12:00:00').getTime();

function task(over: Partial<Task>): Task {
  return {
    key: 'assign:1',
    kind: 'assign',
    name: 'מטלה',
    courseId: 1,
    courseName: 'אינפי',
    dueAt: NOW + 10 * 24 * H,
    cutoffAt: null,
    status: 'notsubmitted',
    url: '',
    ...over,
  };
}

describe('moodOf', () => {
  it.each([
    [10 * 24, 'playing'],
    [5 * 24, 'peckish'],
    [2 * 24, 'hungry'],
    [10, 'crying'],
    [1, 'tantrum'],
  ])('%d hours left -> %s', (hours, mood) => {
    expect(moodOf(task({ dueAt: NOW + hours * H }), NOW)).toBe(mood);
  });

  it('rages when overdue but still submittable', () => {
    expect(moodOf(task({ dueAt: NOW - H, cutoffAt: NOW + H }), NOW)).toBe('rage');
    expect(moodOf(task({ dueAt: NOW - H, cutoffAt: null }), NOW)).toBe('rage');
  });

  it('is sad when the cut-off passed', () => {
    expect(moodOf(task({ dueAt: NOW - 2 * H, cutoffAt: NOW - H }), NOW)).toBe('sad');
    expect(moodOf(task({ dueAt: NOW - 2 * H, status: 'closed' }), NOW)).toBe('sad');
  });

  it('sleeps once handed in, even late', () => {
    expect(moodOf(task({ dueAt: NOW - H, status: 'submitted' }), NOW)).toBe('asleep');
    expect(moodOf(task({ status: 'graded' }), NOW)).toBe('asleep');
    expect(moodOf(task({ status: 'done' }), NOW)).toBe('asleep');
  });

  it('a draft still counts as not handed in', () => {
    expect(moodOf(task({ dueAt: NOW + H, status: 'draft' }), NOW)).toBe('tantrum');
  });
});

describe('headerMood', () => {
  it('follows the most urgent pending task and ignores missed ones', () => {
    const tasks = [
      task({ dueAt: NOW + 5 * 24 * H }),
      task({ dueAt: NOW + 2 * H }),
      task({ dueAt: NOW - 5 * H, cutoffAt: NOW - H }),
    ];
    expect(headerMood(tasks, NOW)).toBe('tantrum');
  });
  it('ignores past tasks even when they can still be handed in late', () => {
    expect(headerMood([task({ dueAt: NOW - 5 * H }), task({ dueAt: NOW + 2 * 24 * H })], NOW)).toBe('hungry');
  });
  it('sleeps when everything is handed in', () => {
    expect(headerMood([task({ status: 'submitted' })], NOW)).toBe('asleep');
    expect(headerMood([], NOW)).toBe('asleep');
  });
});

describe('groupTasks', () => {
  it('buckets by deadline in a fixed order', () => {
    const groups = groupTasks(
      [
        task({ key: 'a', dueAt: NOW + 20 * 24 * H }),
        task({ key: 'b', dueAt: NOW + 3 * H }),
        task({ key: 'c', dueAt: NOW - H }),
        task({ key: 'd', dueAt: NOW + 3 * 24 * H }),
        task({ key: 'e', status: 'submitted' }),
      ],
      NOW,
    );
    expect(groups.map((g) => [g.id, g.tasks.map((t) => t.key)])).toEqual([
      ['overdue', ['c']],
      ['today', ['b']],
      ['week', ['d']],
      ['later', ['a']],
      ['handedIn', ['e']],
    ]);
  });
});

describe('timeLeftLabel', () => {
  it('speaks Hebrew', () => {
    expect(timeLeftLabel(NOW + 2 * 24 * H, NOW)).toBe('עוד יומיים');
    expect(timeLeftLabel(NOW + 5 * H, NOW)).toBe('עוד 5 שעות');
    expect(timeLeftLabel(NOW - H, NOW)).toBe('לפני שעה');
  });
});
