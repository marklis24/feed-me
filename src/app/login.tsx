import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Platform, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Baby } from '../components/Baby';
import { Button } from '../components/Button';
import { T } from '../components/T';
import { TOKEN_PAGE_URL } from '../lib/config';
import { useAppStore, toSyncError } from '../lib/store';
import { colors, font, radius } from '../theme';

const STEPS = [
  'לוחצים על "פתח את Moodle" ומתחברים כרגיל.',
  'בעמוד "מפתחות אבטחה" מעתיקים את המפתח שבשורה "Moodle mobile web service".',
  'חוזרים לכאן, מדביקים ולוחצים "התחבר".',
];

export default function Login() {
  const { login } = useAppStore();
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await login(token.trim());
      router.replace('/');
    } catch (e) {
      const err = toSyncError(e);
      setError(err.kind === 'auth' ? 'המפתח לא עובד. כדאי לוודא שהועתק במלואו.' : err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: 24, gap: 18, maxWidth: 520, width: '100%', alignSelf: 'center' }}>
        <View style={{ alignItems: 'center', gap: 6 }}>
          <Baby pose="hungry" size={150} color="#FFB3C7" />
          <T style={{ fontSize: 30 }}>תאכיל אותי</T>
          <T style={{ color: colors.muted, textAlign: 'center' }}>
            כל מטלה ב-Moodle היא תינוק רעב. מגישים, והוא נרדם שבע.
          </T>
        </View>

        <View style={{ backgroundColor: colors.card, borderRadius: radius.card, padding: 18, gap: 12 }}>
          <T style={{ fontSize: 18 }}>התחברות עם מפתח Moodle</T>
          {STEPS.map((s, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
              <View
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 13,
                  backgroundColor: colors.accentSoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <T>{i + 1}</T>
              </View>
              <T style={{ flex: 1, lineHeight: 22 }}>{s}</T>
            </View>
          ))}
          <Button title="פתח את Moodle" kind="soft" onPress={() => Linking.openURL(TOKEN_PAGE_URL)} />
          <TextInput
            value={token}
            onChangeText={setToken}
            placeholder="הדבקת המפתח כאן"
            placeholderTextColor={colors.muted}
            autoCapitalize="none"
            autoCorrect={false}
            secureTextEntry
            style={{
              fontFamily: font,
              fontSize: 16,
              color: colors.ink,
              borderWidth: 2,
              borderColor: colors.line,
              borderRadius: 16,
              padding: 14,
              textAlign: 'right',
            }}
          />
          {error && <T style={{ color: colors.danger }}>{error}</T>}
          <Button title="התחבר" onPress={submit} busy={busy} disabled={token.trim().length < 10} />
        </View>

        <View style={{ gap: 6, paddingHorizontal: 6 }}>
          <T style={{ color: colors.muted, fontSize: 13, lineHeight: 20 }}>
            🔒 הסיסמה שלך לא עוברת דרכנו. המפתח נשמר רק במכשיר הזה, והאפליקציה פונה ישירות ל-Moodle, בלי שרת באמצע.
          </T>
          {Platform.OS === 'web' && (
            <T style={{ color: colors.muted, fontSize: 13, lineHeight: 20 }}>
              ⚠️ בגרסת הדפדפן המפתח נשמר באחסון של הדפדפן. לא כדאי להתחבר ממחשב משותף.
            </T>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
