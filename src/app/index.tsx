import { Link, Redirect } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Baby } from '../components/Baby';
import { Button } from '../components/Button';
import { FeedingOverlay } from '../components/FeedingOverlay';
import { T } from '../components/T';
import { TaskRow } from '../components/TaskRow';
import { UpdateBanner } from '../components/UpdateBanner';
import { groupTasks, headerMood, MOOD_LABELS, moodOf } from '../lib/mood';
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

  const visible = useMemo(
    () =>
      (snapshot?.tasks ?? []).filter(
        (t) => !settings.hiddenTasks.includes(t.key) && !settings.hiddenCourses.includes(t.courseId),
      ),
    [snapshot, settings],
  );
  const groups = useMemo(() => groupTasks(visible, now), [visible, now]);
  const mood = headerMood(visible, now);
  const pending = visible.filter((t) => !['asleep', 'sad'].includes(moodOf(t, now))).length;

  if (!ready) return null;
  if (!hasToken) return <Redirect href="/login" />;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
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
          <Baby pose={mood} size={150} color="#FFB3C7" />
          <T style={{ fontSize: 20 }}>{MOOD_LABELS[mood]}</T>
          <T style={{ color: colors.muted }}>
            {pending === 0 ? 'כל התינוקות שבעים. אין מה להגיש 🎉' : `${pending} תינוקות מחכים לאוכל`}
          </T>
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

        {groups.map((g) => (
          <View key={g.id} style={{ gap: 10 }}>
            <T style={{ fontSize: 18, color: g.id === 'overdue' ? colors.danger : colors.ink, marginTop: 6 }}>
              {g.title} · {g.tasks.length}
            </T>
            {g.tasks.map((t) => (
              <TaskRow
                key={t.key}
                task={t}
                now={now}
                onHideTask={() => updateSettings({ hiddenTasks: [...settings.hiddenTasks, t.key] })}
                onHideCourse={() => updateSettings({ hiddenCourses: [...settings.hiddenCourses, t.courseId] })}
              />
            ))}
          </View>
        ))}

        {snapshot && groups.length === 0 && (
          <T style={{ textAlign: 'center', color: colors.muted, marginTop: 20 }}>אין משימות בשבועות הקרובים.</T>
        )}
      </ScrollView>
      <FeedingOverlay tasks={justFed} onDone={clearJustFed} />
    </SafeAreaView>
  );
}

const iconBtn = {
  width: 42,
  height: 42,
  borderRadius: 21,
  backgroundColor: colors.card,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
};
