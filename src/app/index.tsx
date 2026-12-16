import { Link, Redirect } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, RefreshControl, ScrollView, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Baby } from '../components/Baby';
import { Button } from '../components/Button';
import { FeedingOverlay } from '../components/FeedingOverlay';
import { HeaderBabies } from '../components/HeaderBabies';
import { MonthCalendar } from '../components/MonthCalendar';
import { T } from '../components/T';
import { TaskRow } from '../components/TaskRow';
import { UpdateBanner } from '../components/UpdateBanner';
import { dayKey, isPast, tasksToShow } from '../lib/calendar';
import { headerMood, MOOD_LABELS, moodOf } from '../lib/mood';
import { useAppStore } from '../lib/store';
import { colors, radius } from '../theme';

function useNow(): number {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

function syncedText(at: number): string {
  return new Date(at).toLocaleString('he-IL', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function Home() {
  const { ready, hasToken, snapshot, settings, syncing, error, sync, updateSettings, justFed, clearJustFed } = useAppStore();
  const now = useNow();

  // Each course shows its current task and the one before it.
  const visible = useMemo(
    () =>
      tasksToShow(
        (snapshot?.tasks ?? []).filter(
          (t) => !settings.hiddenTasks.includes(t.key) && !settings.hiddenCourses.includes(t.courseId),
        ),
        now,
      ),
    [snapshot, settings, now],
  );
  const [view, setView] = useState(() => ({ year: new Date().getFullYear(), month: new Date().getMonth() }));
  const [selected, setSelected] = useState<string | null>(null);
  const listed = selected ? visible.filter((t) => dayKey(t.dueAt) === selected) : visible;
  const currentList = listed.filter((t) => !isPast(t, now));
  const pastList = listed.filter((t) => isPast(t, now)).reverse();
  // Babies the student tapped take over the header.
  const [focusKeys, setFocusKeys] = useState<string[]>([]);
  const focused = visible.filter((t) => focusKeys.includes(t.key));
  const scroll = useRef<ScrollViewInstance>(null);
  const focus = (keys: string[]) => {
    setFocusKeys(keys);
    if (keys.length) scroll.current?.scrollTo({ y: 0, animated: true });
  };
  const mood = headerMood(visible, now);
  // Only the near future matters: past tasks are history.
  const pending = visible.filter((t) => !isPast(t, now) && moodOf(t, now) !== 'asleep').length;

  const row = (t: (typeof visible)[number]) => (
    <TaskRow
      key={t.key}
      task={t}
      now={now}
      onBabyPress={() => focus([t.key])}
      onHideTask={() => updateSettings({ hiddenTasks: [...settings.hiddenTasks, t.key] })}
      onHideCourse={() => updateSettings({ hiddenCourses: [...settings.hiddenCourses, t.courseId] })}
    />
  );

  if (!ready) return null;
  if (!hasToken) return <Redirect href="/login" />;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        ref={scroll}
        contentContainerStyle={{ padding: 16, gap: 14, maxWidth: 640, width: '100%', alignSelf: 'center' }}
        refreshControl={<RefreshControl refreshing={syncing} onRefresh={sync} tintColor={colors.accent} />}
      >
        <UpdateBanner />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <T style={{ fontSize: 26 }}>תאכיל אותי</T>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {Platform.OS === 'web' && (
              <Pressable onPress={sync} accessibilityLabel="רענון" style={iconBtn}>
                <T style={{ fontSize: 18 }}>{syncing ? '⏳' : '🔄'}</T>
              </Pressable>
            )}
            <Link href="/settings" asChild>
              <Pressable accessibilityLabel="הגדרות" style={iconBtn}>
                <T style={{ fontSize: 18 }}>⚙️</T>
              </Pressable>
            </Link>
          </View>
        </View>

        <View style={{ backgroundColor: colors.card, borderRadius: radius.card, padding: 18, alignItems: 'center', gap: 6 }}>
          {focused.length ? (
            <HeaderBabies key={focusKeys.join()} tasks={focused} now={now} onClose={() => focus([])} />
          ) : (
            <>
              <Baby pose={mood} size={120} color="#FFB3C7" />
              <T style={{ fontSize: 20 }}>{MOOD_LABELS[mood]}</T>
              <T style={{ color: colors.muted }}>
                {pending === 0 ? 'כל התינוקות שבעים. אין מה להגיש 🎉' : `${pending} תינוקות מחכים לאוכל`}
              </T>
            </>
          )}
          {snapshot && <T style={{ color: colors.muted, fontSize: 12 }}>עודכן לאחרונה ב-{syncedText(snapshot.syncedAt)}</T>}
        </View>

        {error && (
          <View style={{ backgroundColor: colors.dangerSoft, borderRadius: radius.card, padding: 14, gap: 10 }}>
            <T style={{ color: colors.danger }}>{error.message}</T>
            {error.kind === 'auth' && (
              <Link href="/login" asChild>
                <Button title="הדבקת מפתח חדש" kind="danger" onPress={() => {}} />
              </Link>
            )}
          </View>
        )}

        <MonthCalendar
          year={view.year}
          month={view.month}
          tasks={visible}
          now={now}
          selected={selected}
          onSelect={(key) => {
            setSelected(key);
            focus(key ? visible.filter((t) => dayKey(t.dueAt) === key).map((t) => t.key) : []);
          }}
          onMonthChange={(year, month) => {
            setView({ year, month });
            setSelected(null);
          }}
        />

        <View style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
            <T style={{ fontSize: 18 }}>{selected ? dayTitle(selected) : 'המשימה הנוכחית בכל קורס'}</T>
            {selected && (
              <Pressable onPress={() => setSelected(null)} hitSlop={8}>
                <T style={{ color: colors.accent }}>הצג הכל</T>
              </Pressable>
            )}
          </View>
          {currentList.map(row)}
          {pastList.length > 0 && (
            <T style={{ fontSize: 16, color: colors.muted, marginTop: 8 }}>{selected ? 'המועד חלף' : 'המטלה הקודמת בכל קורס'}</T>
          )}
          {pastList.map(row)}
          {snapshot && listed.length === 0 && (
            <T style={{ textAlign: 'center', color: colors.muted, marginTop: 10 }}>
              {selected ? 'אין הגשות ביום הזה. התינוקות נחים 😌' : 'אין משימות.'}
            </T>
          )}
        </View>
      </ScrollView>
      <FeedingOverlay tasks={justFed} onDone={clearJustFed} />
    </SafeAreaView>
  );
}

function dayTitle(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('he-IL', { weekday: 'long', day: 'numeric', month: 'long' });
}

const iconBtn = {
  width: 42,
  height: 42,
  borderRadius: 21,
  backgroundColor: colors.card,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
};
