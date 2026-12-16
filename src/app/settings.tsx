import { Link, router } from 'expo-router';
import { Linking, Pressable, ScrollView, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { T } from '../components/T';
import { GITHUB_REPO, MOODLE_URL } from '../lib/config';
import { ensurePermission, remindersSupported } from '../lib/notifications';
import { useAppStore } from '../lib/store';
import { colors, radius } from '../theme';

const HOUR_OPTIONS = [72, 48, 24, 12, 6, 3, 1];
const hourLabel = (h: number) => (h >= 24 ? (h === 24 ? 'יום' : h === 48 ? 'יומיים' : `${h / 24} ימים`) : h === 1 ? 'שעה' : `${h} שעות`);

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ backgroundColor: colors.card, borderRadius: radius.card, padding: 18, gap: 12 }}>
      <T style={{ fontSize: 18 }}>{title}</T>
      {children}
    </View>
  );
}

export default function Settings() {
  const { settings, updateSettings, snapshot, logout } = useAppStore();
  const tasks = snapshot?.tasks ?? [];
  const courseName = (id: number) => tasks.find((t) => t.courseId === id)?.courseName ?? `קורס ${id}`;
  const taskName = (key: string) => tasks.find((t) => t.key === key)?.name ?? key;

  async function toggleReminders(on: boolean) {
    if (on && !(await ensurePermission())) return;
    await updateSettings({ remindersEnabled: on });
  }

  function toggleHour(h: number) {
    const has = settings.reminderHours.includes(h);
    const next = has ? settings.reminderHours.filter((x) => x !== h) : [...settings.reminderHours, h];
    updateSettings({ reminderHours: next.sort((a, b) => b - a) });
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, maxWidth: 640, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <T style={{ fontSize: 26 }}>הגדרות</T>
          <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} hitSlop={10}>
            <T style={{ fontSize: 16, color: colors.accent }}>חזרה</T>
          </Pressable>
        </View>

        <Card title="🔔 תזכורות">
          {remindersSupported ? (
            <>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <T>תזכורות לפני הגשה</T>
                <Switch
                  value={settings.remindersEnabled}
                  onValueChange={toggleReminders}
                  trackColor={{ true: colors.accent, false: colors.line }}
                />
              </View>
              <T style={{ color: colors.muted, fontSize: 13 }}>כמה זמן לפני ההגשה להזכיר:</T>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {HOUR_OPTIONS.map((h) => {
                  const on = settings.reminderHours.includes(h);
                  return (
                    <Pressable
                      key={h}
                      onPress={() => toggleHour(h)}
                      disabled={!settings.remindersEnabled}
                      style={{
                        paddingHorizontal: 14,
                        paddingVertical: 8,
                        borderRadius: radius.pill,
                        backgroundColor: on ? colors.accent : colors.accentSoft,
                        opacity: settings.remindersEnabled ? 1 : 0.5,
                      }}
                    >
                      <T style={{ color: on ? '#fff' : colors.ink }}>{hourLabel(h)}</T>
                    </Pressable>
                  );
                })}
              </View>
            </>
          ) : (
            <T style={{ color: colors.muted, lineHeight: 22 }}>
              בגרסת הדפדפן אין תזכורות כשהאתר סגור. כדי לקבל תזכורות צריך את אפליקציית ה-Android.
            </T>
          )}
        </Card>

        <Card title="🙈 מוסתרים">
          {settings.hiddenCourses.length === 0 && settings.hiddenTasks.length === 0 && (
            <T style={{ color: colors.muted }}>אין משימות או קורסים מוסתרים. כדי להסתיר, לוחצים על ⋯ ליד משימה.</T>
          )}
          {settings.hiddenCourses.map((id) => (
            <HiddenRow
              key={`c${id}`}
              label={`קורס: ${courseName(id)}`}
              onShow={() => updateSettings({ hiddenCourses: settings.hiddenCourses.filter((x) => x !== id) })}
            />
          ))}
          {settings.hiddenTasks.map((k) => (
            <HiddenRow
              key={k}
              label={taskName(k)}
              onShow={() => updateSettings({ hiddenTasks: settings.hiddenTasks.filter((x) => x !== k) })}
            />
          ))}
        </Card>

        <Card title="🔒 פרטיות">
          <T style={{ color: colors.muted, lineHeight: 22 }}>
            האפליקציה פונה רק ל-{MOODLE_URL.replace('https://', '')}. אין שרת, אין איסוף נתונים, והמפתח נשמר רק במכשיר הזה.
            אם המכשיר אבד, אפשר לבטל את המפתח בעמוד "מפתחות אבטחה" ב-Moodle (כפתור "איפוס").
          </T>
          <Pressable onPress={() => Linking.openURL(`https://github.com/${GITHUB_REPO}`)}>
            <T style={{ color: colors.lilac }}>הקוד פתוח ב-GitHub</T>
          </Pressable>
          <Link href="/babies" asChild>
            <Pressable>
              <T style={{ color: colors.lilac }}>הכירו את התינוקות 👶</T>
            </Pressable>
          </Link>
        </Card>

        <Button
          title="התנתק ומחק את המפתח"
          kind="danger"
          onPress={async () => {
            await logout();
            router.replace('/login');
          }}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

function HiddenRow({ label, onShow }: { label: string; onShow: () => void }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
      <T style={{ flex: 1 }} numberOfLines={1}>
        {label}
      </T>
      <Pressable onPress={onShow} hitSlop={8}>
        <T style={{ color: colors.accent }}>הצג</T>
      </Pressable>
    </View>
  );
}
