import { planReminders } from './reminders';
import { DEFAULT_SETTINGS, type Task } from './types';

const H = 3600_000;
const NOW = Date.UTC(2026, 11, 16, 12);
const t = (over: Partial<Task>): Task => ({
  key: 'assign:1',
  kind: 'assign',
  name: 'תרגיל 3',
  courseId: 7,
  courseName: 'אינפי 1',
  dueAt: NOW + 30 * H,
  cutoffAt: null,
  status: 'notsubmitted',
  url: '',
  ...over,
});

describe('planReminders', () => {
  it('schedules 24h and 3h before, skipping times already past', () => {
    const r = planReminders([t({}), t({ key: 'b', dueAt: NOW + 10 * H })], DEFAULT_SETTINGS, NOW);
    expect(r.map((x) => [x.taskKey, (x.at - NOW) / H])).toEqual([
      ['assign:1', 6],
      ['b', 7],
      ['assign:1', 27],
    ]);
    expect(r[0].title).toContain('בוכה');
    expect(r[1].title).toContain('בהתקף זעם');
  });

  it('skips handed-in, closed and hidden tasks, and respects the switch', () => {
    const tasks = [
      t({ status: 'submitted' }),
      t({ status: 'closed' }),
      t({ key: 'h' }),
      t({ key: 'c', courseId: 9 }),
    ];
    const settings = { ...DEFAULT_SETTINGS, hiddenTasks: ['h'], hiddenCourses: [9] };
    expect(planReminders(tasks, settings, NOW)).toEqual([]);
    expect(planReminders([t({})], { ...DEFAULT_SETTINGS, remindersEnabled: false }, NOW)).toEqual([]);
  });
});
