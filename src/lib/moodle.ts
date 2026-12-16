import { HISTORY_DAYS, MOODLE_URL } from './config';
import type { Task, TaskStatus } from './types';

export class MoodleError extends Error {
  constructor(
    message: string,
    readonly code: string,
  ) {
    super(message);
  }
  /** The key was revoked, expired or mistyped: the student has to paste a new one. */
  get isAuth(): boolean {
    return ['invalidtoken', 'accessexception', 'invalidlogin'].includes(this.code);
  }
}

type Fetch = typeof fetch;

/** Flattens nested params the way Moodle's REST server expects: a[0][b]=1. */
export function encodeParams(params: Record<string, unknown>, prefix = ''): [string, string][] {
  const out: [string, string][] = [];
  for (const [k, v] of Object.entries(params)) {
    const key = prefix ? `${prefix}[${k}]` : k;
    if (v === undefined || v === null) continue;
    if (typeof v === 'object') out.push(...encodeParams(v as Record<string, unknown>, key));
    else out.push([key, typeof v === 'boolean' ? (v ? '1' : '0') : String(v)]);
  }
  return out;
}

export class MoodleClient {
  constructor(
    private readonly token: string,
    private readonly baseUrl = MOODLE_URL,
    private readonly fetchImpl: Fetch = (...a) => fetch(...a),
  ) {}

  async call<T>(wsfunction: string, params: Record<string, unknown> = {}): Promise<T> {
    const body = new URLSearchParams([
      ['wstoken', this.token],
      ['wsfunction', wsfunction],
      ['moodlewsrestformat', 'json'],
      ...encodeParams(params),
    ]);
    let res: Response;
    try {
      res = await this.fetchImpl(`${this.baseUrl}/webservice/rest/server.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      });
    } catch {
      throw new MoodleError('אין חיבור ל-Moodle', 'network');
    }
    if (!res.ok) throw new MoodleError(`Moodle החזיר שגיאה ${res.status}`, 'http');
    const data = await res.json();
    if (data && typeof data === 'object' && ('exception' in data || 'errorcode' in data)) {
      throw new MoodleError(data.message ?? 'שגיאה מ-Moodle', data.errorcode ?? 'unknown');
    }
    return data as T;
  }
}

// ---- Response shapes (only the fields we read) ----

interface SiteInfo {
  userid: number;
  fullname: string;
  sitename: string;
}

interface ActionEvent {
  id: number;
  name: string;
  modulename?: string;
  instance?: number;
  timesort: number;
  url: string;
  course?: { id: number; fullname: string; shortname: string };
  action?: { url: string; actionable: boolean };
}

interface AssignCourse {
  id: number;
  fullname: string;
  shortname: string;
  assignments: {
    id: number;
    cmid: number;
    course: number;
    name: string;
    duedate: number;
    cutoffdate: number;
    nosubmissions?: number;
  }[];
}

interface SubmissionStatus {
  lastattempt?: {
    submission?: { status: string };
    teamsubmission?: { status: string };
    gradingstatus?: string;
    extensionduedate?: number | null;
  };
  feedback?: { grade?: { grade?: string | null } | null };
}

interface QuizAttempts {
  attempts: { state: string }[];
}

/**
 * TAU course names look like "0366201001 - מבוא להסתברות0366201001 - Introduction to Probability Theory":
 * keep only the Hebrew name. The code is used to find where the English half starts, since some
 * names end in a digit ("... רגילות 1" + "0366210301").
 */
export function cleanCourseName(raw: string): string {
  const m = raw.match(/^\s*(\d{5,})\s*-\s*(.*)$/s);
  let name = raw;
  if (m) {
    const [, code, rest] = m;
    const again = rest.indexOf(code);
    name = again >= 0 ? rest.slice(0, again) : rest;
  }
  // No code to split on: drop a trailing Latin part if a Hebrew part exists.
  if (/[\u0590-\u05FF]/.test(name)) name = name.replace(/\s*[-–|]?\s*[A-Za-z][^\u0590-\u05FF]*$/, '');
  return name.trim() || raw.trim();
}

export async function verifyToken(client: MoodleClient): Promise<SiteInfo> {
  return client.call<SiteInfo>('core_webservice_get_site_info');
}

/** Runs tasks with at most `limit` in flight, so we don't hammer the university server. */
async function mapLimit<T, R>(items: T[], limit: number, fn: (t: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

export function assignStatus(s: SubmissionStatus, closed: boolean): TaskStatus {
  const grade = s.feedback?.grade?.grade;
  if (s.lastattempt?.gradingstatus === 'graded' || (grade !== undefined && grade !== null && grade !== '')) {
    return 'graded';
  }
  const status = s.lastattempt?.teamsubmission?.status ?? s.lastattempt?.submission?.status ?? 'new';
  if (status === 'submitted') return 'submitted';
  if (closed) return 'closed';
  if (status === 'draft') return 'draft';
  return 'notsubmitted';
}

async function fetchAssignments(client: MoodleClient, baseUrl: string, now: number): Promise<Task[]> {
  const { courses } = await client.call<{ courses: AssignCourse[] }>('mod_assign_get_assignments');
  const since = now - HISTORY_DAYS * 24 * 3600_000;
  const relevant = courses.flatMap((c) =>
    c.assignments
      .filter((a) => a.duedate > 0 && a.duedate * 1000 >= since && !a.nosubmissions)
      .map((a) => ({ a, c })),
  );
  return mapLimit(relevant, 6, async ({ a, c }) => {
    const s = await client.call<SubmissionStatus>('mod_assign_get_submission_status', { assignid: a.id });
    const ext = s.lastattempt?.extensionduedate;
    const dueAt = Math.max(a.duedate, ext ?? 0) * 1000;
    const cutoffAt = a.cutoffdate > 0 ? Math.max(a.cutoffdate * 1000, dueAt) : null;
    const closed = cutoffAt !== null && cutoffAt <= now;
    return {
      key: `assign:${a.id}`,
      kind: 'assign',
      name: a.name,
      courseId: c.id,
      courseName: cleanCourseName(c.fullname || c.shortname),
      dueAt,
      cutoffAt,
      status: assignStatus(s, closed),
      url: `${baseUrl}/mod/assign/view.php?id=${a.cmid}`,
    } satisfies Task;
  });
}

async function fetchActionEvents(client: MoodleClient, now: number): Promise<ActionEvent[]> {
  const from = Math.floor((now - HISTORY_DAYS * 24 * 3600_000) / 1000);
  const events: ActionEvent[] = [];
  let after: number | undefined;
  for (let page = 0; page < 10; page++) {
    const res = await client.call<{ events: ActionEvent[] }>('core_calendar_get_action_events_by_timesort', {
      timesortfrom: from,
      limitnum: 50,
      aftereventid: after,
    });
    events.push(...res.events);
    if (res.events.length < 50) break;
    after = res.events[res.events.length - 1].id;
  }
  return events;
}

/**
 * Every task the student has. Assignments come with exact submission status; other activities
 * (quizzes, forums with due dates, workshops...) come from the calendar's "needs action" list.
 */
export async function fetchTasks(client: MoodleClient, now = Date.now(), baseUrl = MOODLE_URL): Promise<Task[]> {
  const [assignments, events] = await Promise.all([
    fetchAssignments(client, baseUrl, now),
    fetchActionEvents(client, now),
  ]);
  const others = events.filter((e) => e.modulename !== 'assign');
  const otherTasks = await mapLimit(others, 6, async (e): Promise<Task> => {
    const kind = e.modulename === 'quiz' ? 'quiz' : 'other';
    let status: TaskStatus = 'notsubmitted';
    if (kind === 'quiz' && e.instance) {
      try {
        const { attempts } = await client.call<QuizAttempts>('mod_quiz_get_user_attempts', {
          quizid: e.instance,
          status: 'all',
        });
        if (attempts.some((a) => a.state === 'finished')) status = 'done';
        else if (attempts.some((a) => a.state === 'inprogress')) status = 'draft';
      } catch (err) {
        if (err instanceof MoodleError && err.isAuth) throw err;
      }
    }
    // Not actionable before the deadline just means "not open yet"; after it, the chance is gone.
    if (e.action && !e.action.actionable && status === 'notsubmitted' && e.timesort * 1000 <= now) status = 'closed';
    return {
      key: e.modulename && e.instance ? `${kind}:${e.instance}` : `event:${e.id}`,
      kind,
      name: e.name,
      courseId: e.course?.id ?? 0,
      courseName: cleanCourseName(e.course?.fullname || e.course?.shortname || ''),
      dueAt: e.timesort * 1000,
      cutoffAt: null,
      status,
      url: e.url || e.action?.url || baseUrl,
    };
  });
  return [...assignments, ...otherTasks];
}

/**
 * The calendar only lists activities that still need action, so a quiz the student finished
 * simply disappears. Keep it, marked done, so its baby falls asleep instead of vanishing.
 */
export function mergeWithPrevious(fresh: Task[], previous: Task[], now: number): Task[] {
  const freshKeys = new Set(fresh.map((t) => t.key));
  const kept = previous
    .filter((t) => t.kind !== 'assign' && !freshKeys.has(t.key))
    .filter((t) => t.dueAt >= now - HISTORY_DAYS * 24 * 3600_000)
    .map((t) => (t.status === 'notsubmitted' || t.status === 'draft' ? { ...t, status: 'done' as const } : t));
  return [...fresh, ...kept];
}
