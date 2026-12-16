import { Pressable, View } from 'react-native';
import { dayKey, isPast, monthGrid, MONTHS, tasksByDay, WEEKDAYS } from '../lib/calendar';
import { moodOf } from '../lib/mood';
import type { Task } from '../lib/types';
import { colors, radius } from '../theme';
import { Baby, onesieColor } from './Baby';
import { T } from './T';

const MAX_BABIES = 2;

/** Month grid, Sunday on the right. Each day shows the babies whose deadline falls on it. */
export function MonthCalendar({
  year,
  month,
  tasks,
  now,
  selected,
  onSelect,
  onMonthChange,
}: {
  year: number;
  month: number;
  tasks: Task[];
  now: number;
  selected: string | null;
  onSelect: (key: string | null) => void;
  onMonthChange: (year: number, month: number) => void;
}) {
  const weeks = monthGrid(year, month);
  const byDay = tasksByDay(tasks);
  const today = dayKey(now);
  const shift = (d: number) => {
    const m = new Date(year, month + d, 1);
    onMonthChange(m.getFullYear(), m.getMonth());
  };

  return (
    <View style={{ backgroundColor: colors.card, borderRadius: radius.card, padding: 10, gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 }}>
        <Pressable onPress={() => shift(-1)} hitSlop={12} accessibilityLabel="החודש הקודם" style={navBtn}>
          <T style={{ fontSize: 18 }}>→</T>
        </Pressable>
        <Pressable onPress={() => onMonthChange(new Date(now).getFullYear(), new Date(now).getMonth())}>
          <T style={{ fontSize: 19 }}>
            {MONTHS[month]} {year}
          </T>
        </Pressable>
        <Pressable onPress={() => shift(1)} hitSlop={12} accessibilityLabel="החודש הבא" style={navBtn}>
          <T style={{ fontSize: 18 }}>←</T>
        </Pressable>
      </View>

      <View style={{ flexDirection: 'row' }}>
        {WEEKDAYS.map((w) => (
          <T key={w} style={{ flex: 1, textAlign: 'center', color: colors.muted, fontSize: 12 }}>
            {w}
          </T>
        ))}
      </View>

      {weeks.map((week) => (
        <View key={week[0].key} style={{ flexDirection: 'row', gap: 3 }}>
          {week.map((day) => {
            const list = byDay.get(day.key) ?? [];
            const isToday = day.key === today;
            const isSel = day.key === selected;
            const angry = list.some((t) => !isPast(t, now) && moodOf(t, now) === 'tantrum');
            return (
              <Pressable
                key={day.key}
                onPress={() => onSelect(isSel ? null : day.key)}
                accessibilityLabel={`${day.date} ${MONTHS[month]}, ${list.length} משימות`}
                style={{
                  flex: 1,
                  minHeight: 66,
                  borderRadius: 12,
                  paddingTop: 3,
                  alignItems: 'center',
                  backgroundColor: isSel ? colors.accentSoft : list.length ? '#FFF9F2' : 'transparent',
                  borderWidth: isToday || angry ? 2 : 0,
                  borderColor: angry ? colors.danger : colors.accent,
                  opacity: day.inMonth ? 1 : 0.35,
                }}
              >
                <T style={{ fontSize: 12, color: isToday ? colors.accent : colors.ink }}>{day.date}</T>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }}>
                  {list.slice(0, MAX_BABIES).map((t) => (
                    <Baby key={t.key} pose={moodOf(t, now)} color={onesieColor(t.courseId)} size={list.length > 1 ? 22 : 34} faded={isPast(t, now)} />
                  ))}
                </View>
                {list.length > MAX_BABIES && <T style={{ fontSize: 10, color: colors.muted }}>+{list.length - MAX_BABIES}</T>}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const navBtn = {
  width: 36,
  height: 36,
  borderRadius: 18,
  backgroundColor: colors.accentSoft,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
};
