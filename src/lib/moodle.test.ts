import { assignStatus, cleanCourseName, encodeParams, fetchTasks, mergeWithPrevious, MoodleClient, MoodleError } from './moodle';
import type { Task } from './types';

const NOW = Date.UTC(2026, 11, 16, 12);
const S = (ms: number) => Math.floor(ms / 1000);
const DAY = 86400_000;

function fakeFetch(handlers: Record<string, (p: URLSearchParams) => unknown>) {
  const calls: URLSearchParams[] = [];
  const impl = (async (_url: string, init: RequestInit) => {
    const p = new URLSearchParams(init.body as string);
    calls.push(p);
    const h = handlers[p.get('wsfunction')!];
    if (!h) throw new Error(`unexpected ${p.get('wsfunction')}`);
    return { ok: true, status: 200, json: async () => h(p) } as Response;
  }) as typeof fetch;
  return { impl, calls };
}

describe('encodeParams', () => {
  it('flattens nested params Moodle-style', () => {
    expect(encodeParams({ a: 1, b: [5, 6], c: { d: true } })).toEqual([
      ['a', '1'],
      ['b[0]', '5'],
      ['b[1]', '6'],
      ['c[d]', '1'],
    ]);
  });
});

describe('MoodleClient', () => {
  it('turns Moodle error payloads into auth errors', async () => {
    const { impl } = fakeFetch({
      core_webservice_get_site_info: () => ({ exception: 'x', errorcode: 'invalidtoken', message: 'Invalid token' }),
    });
    const err = await new MoodleClient('t', 'https://m', impl).call<never>('core_webservice_get_site_info').catch((e: MoodleError) => e);
    expect(err).toBeInstanceOf(MoodleError);
    expect(err.isAuth).toBe(true);
  });
});

describe('assignStatus', () => {
  it('maps Moodle submission states', () => {
    expect(assignStatus({ lastattempt: { submission: { status: 'submitted' } } }, false)).toBe('submitted');
    expect(assignStatus({ lastattempt: { submission: { status: 'draft' } } }, false)).toBe('draft');
    expect(assignStatus({ lastattempt: { submission: { status: 'new' } } }, false)).toBe('notsubmitted');
    expect(assignStatus({ lastattempt: { submission: { status: 'new' } } }, true)).toBe('closed');
    expect(assignStatus({ lastattempt: { gradingstatus: 'graded' } }, true)).toBe('graded');
    expect(assignStatus({ lastattempt: { teamsubmission: { status: 'submitted' } } }, false)).toBe('submitted');
  });
});

describe('fetchTasks', () => {
  it('combines assignments with other calendar activities', async () => {
    const { impl } = fakeFetch({
      mod_assign_get_assignments: () => ({
        courses: [
          {
            id: 7,
            fullname: 'חדו"א 1',
            shortname: 'אינפי 1',
            assignments: [
              { id: 1, cmid: 11, course: 7, name: 'תרגיל 3', duedate: S(NOW + 2 * DAY), cutoffdate: S(NOW + 4 * DAY) },
              { id: 2, cmid: 12, course: 7, name: 'ישן מדי', duedate: S(NOW - 60 * DAY), cutoffdate: 0 },
              { id: 3, cmid: 13, course: 7, name: 'בלי מועד', duedate: 0, cutoffdate: 0 },
            ],
          },
        ],
      }),
      mod_assign_get_submission_status: () => ({
        lastattempt: { submission: { status: 'draft' }, extensionduedate: S(NOW + 3 * DAY) },
      }),
      core_calendar_get_action_events_by_timesort: () => ({
        events: [
          { id: 90, name: 'תרגיל 3 להגשה', modulename: 'assign', instance: 1, timesort: S(NOW), url: '' },
          {
            id: 91,
            name: 'בוחן 2',
            modulename: 'quiz',
            instance: 5,
            timesort: S(NOW + DAY),
            url: 'https://m/mod/quiz/view.php?id=20',
            course: { id: 8, fullname: 'פיזיקה', shortname: 'פיז' },
            action: { url: '', actionable: true },
          },
        ],
      }),
      mod_quiz_get_user_attempts: () => ({ attempts: [{ state: 'finished' }] }),
    });
    const tasks = await fetchTasks(new MoodleClient('t', 'https://m', impl), NOW, 'https://m');
    expect(tasks).toEqual([
      {
        key: 'assign:1',
        kind: 'assign',
        name: 'תרגיל 3',
        courseId: 7,
        courseName: 'חדו"א 1',
        dueAt: S(NOW + 3 * DAY) * 1000,
        cutoffAt: S(NOW + 4 * DAY) * 1000,
        status: 'draft',
        url: 'https://m/mod/assign/view.php?id=11',
      },
      {
        key: 'quiz:5',
        kind: 'quiz',
        name: 'בוחן 2',
        courseId: 8,
        courseName: 'פיזיקה',
        dueAt: S(NOW + DAY) * 1000,
        cutoffAt: null,
        status: 'done',
        url: 'https://m/mod/quiz/view.php?id=20',
      },
    ]);
  });
});

describe('mergeWithPrevious', () => {
  it('keeps activities that left the calendar as done', () => {
    const quiz: Task = {
      key: 'quiz:5',
      kind: 'quiz',
      name: 'בוחן',
      courseId: 1,
      courseName: 'x',
      dueAt: NOW + DAY,
      cutoffAt: null,
      status: 'notsubmitted',
      url: '',
    };
    expect(mergeWithPrevious([], [quiz], NOW)).toEqual([{ ...quiz, status: 'done' }]);
    expect(mergeWithPrevious([quiz], [quiz], NOW)).toEqual([quiz]);
  });
});

describe('cleanCourseName', () => {
  it.each([
    ['0366201001 - מבוא להסתברות0366201001 - Introduction to Probability Theory', 'מבוא להסתברות'],
    ['0366210301 - משוואות דיפרנציאליות רגילות 10366210301 - Ordinary Differential Equations 1', 'משוואות דיפרנציאליות רגילות 1'],
    ['0609101301 - מהי יהדות? מבוא למחשבת ישראל לדורותיה0609101301 - What is Judaism?', 'מהי יהדות? מבוא למחשבת ישראל לדורותיה'],
    ['0368216001 - אלגוריתמים', 'אלגוריתמים'],
    ['אלגברה לינארית - Linear Algebra', 'אלגברה לינארית'],
    ['Algorithms', 'Algorithms'],
  ])('%s', (raw, clean) => {
    expect(cleanCourseName(raw)).toBe(clean);
  });
});
