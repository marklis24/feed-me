export type TaskStatus =
  | 'notsubmitted' // nothing handed in yet
  | 'draft' // started but not sent
  | 'submitted' // handed in, waiting for grading
  | 'graded' // has a grade
  | 'done' // non-assignment activity that no longer needs action (e.g. quiz attempted)
  | 'closed'; // deadline and cut-off passed with nothing handed in

export type TaskKind = 'assign' | 'quiz' | 'other';

export interface Task {
  /** Stable key: `${kind}:${instance}` for activities, `event:${id}` otherwise. */
  key: string;
  kind: TaskKind;
  name: string;
  courseId: number;
  courseName: string;
  /** Unix ms. */
  dueAt: number;
  /** Unix ms after which submitting is impossible; null when Moodle allows late submissions forever. */
  cutoffAt: number | null;
  status: TaskStatus;
  url: string;
}

export type Mood =
  | 'playing' // > 7 days
  | 'peckish' // 3-7 days
  | 'hungry' // 1-3 days
  | 'crying' // < 24h
  | 'tantrum' // < 3h
  | 'rage' // overdue but still submittable
  | 'asleep' // handed in
  | 'sad'; // closed without submission

export interface Settings {
  remindersEnabled: boolean;
  /** Hours before the deadline to remind, e.g. [24, 3]. */
  reminderHours: number[];
  hiddenTasks: string[];
  hiddenCourses: number[];
}

export const DEFAULT_SETTINGS: Settings = {
  remindersEnabled: true,
  reminderHours: [24, 3],
  hiddenTasks: [],
  hiddenCourses: [],
};

export interface Snapshot {
  tasks: Task[];
  syncedAt: number;
}
