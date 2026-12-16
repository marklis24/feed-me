import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { canStillSubmit, moodOf, timeLeftLabel } from '../lib/mood';
import type { Task, TaskStatus } from '../lib/types';
import { colors, radius } from '../theme';
import { Baby, onesieColor } from './Baby';
import { T } from './T';

const STATUS: Record<TaskStatus, { label: string; bg: string; fg: string }> = {
  notsubmitted: { label: 'לא הוגש', bg: colors.accentSoft, fg: colors.ink },
  draft: { label: 'טיוטה', bg: '#FFF1C9', fg: '#8A6A00' },
  submitted: { label: 'הוגש', bg: colors.okSoft, fg: colors.ok },
  graded: { label: 'נבדק', bg: colors.lilacSoft, fg: colors.lilac },
  done: { label: 'בוצע', bg: colors.okSoft, fg: colors.ok },
  closed: { label: 'נסגר', bg: '#EEE6E0', fg: colors.muted },
};

function statusOf(task: Task, now: number) {
  if ((task.status === 'notsubmitted' || task.status === 'draft') && task.dueAt <= now && canStillSubmit(task, now)) {
    return { label: 'באיחור', bg: colors.dangerSoft, fg: colors.danger };
  }
  if (task.status === 'notsubmitted' && task.dueAt <= now) return STATUS.closed;
  return STATUS[task.status];
}

function dueText(dueAt: number): string {
  return new Date(dueAt).toLocaleString('he-IL', {
    weekday: 'short',
    day: 'numeric',
    month: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function TaskRow({
  task,
  now,
  onHideTask,
  onHideCourse,
}: {
  task: Task;
  now: number;
  onHideTask: () => void;
  onHideCourse: () => void;
}) {
  const [menu, setMenu] = useState(false);
  const mood = moodOf(task, now);
  const st = statusOf(task, now);
  const urgent = mood === 'tantrum' || mood === 'rage';
  return (
    <View
      style={{
        backgroundColor: colors.card,
        borderRadius: radius.card,
        borderWidth: urgent ? 2 : 0,
        borderColor: colors.danger,
        overflow: 'hidden',
      }}
    >
      <Pressable
        onPress={() => Linking.openURL(task.url)}
        onLongPress={() => setMenu((m) => !m)}
        accessibilityRole="link"
        accessibilityHint="פותח את המשימה ב-Moodle. לחיצה ארוכה להסתרה."
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, opacity: pressed ? 0.8 : 1 })}
      >
        <Baby pose={mood} color={onesieColor(task.courseId)} size={66} />
        <View style={{ flex: 1, gap: 3 }}>
          <T style={{ fontSize: 16 }} numberOfLines={2}>
            {task.name}
          </T>
          <T style={{ color: colors.muted, fontSize: 13 }} numberOfLines={1}>
            {task.courseName} · {dueText(task.dueAt)}
          </T>
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
            <View style={{ backgroundColor: st.bg, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 }}>
              <T style={{ color: st.fg, fontSize: 12 }}>{st.label}</T>
            </View>
            {mood !== 'asleep' && mood !== 'sad' && (
              <T style={{ fontSize: 13, color: urgent ? colors.danger : colors.ink }}>{timeLeftLabel(task.dueAt, now)}</T>
            )}
          </View>
        </View>
        <Pressable onPress={() => setMenu((m) => !m)} hitSlop={10} accessibilityLabel="אפשרויות">
          <T style={{ fontSize: 20, color: colors.muted, paddingHorizontal: 4 }}>⋯</T>
        </Pressable>
      </Pressable>
      {menu && (
        <View style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: colors.line }}>
          <Pressable onPress={onHideTask} style={{ flex: 1, padding: 12, alignItems: 'center' }}>
            <T style={{ color: colors.muted }}>הסתר משימה</T>
          </Pressable>
          <Pressable onPress={onHideCourse} style={{ flex: 1, padding: 12, alignItems: 'center', borderStartWidth: 1, borderStartColor: colors.line }}>
            <T style={{ color: colors.muted }}>הסתר את {task.courseName}</T>
          </Pressable>
        </View>
      )}
    </View>
  );
}
