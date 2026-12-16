import Constants from 'expo-constants';
import { useEffect, useState } from 'react';
import { Linking, Platform, Pressable } from 'react-native';
import { GITHUB_REPO } from '../lib/config';
import { colors, radius } from '../theme';
import { T } from './T';

/** "1.2.0" > "1.10.0"? Compares numerically, part by part. */
export function isNewer(latest: string, current: string): boolean {
  const a = latest.replace(/^v/, '').split('.').map(Number);
  const b = current.split('.').map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d !== 0) return d > 0;
  }
  return false;
}

/** The APK is installed outside the Play Store, so it has to tell the student about new versions itself. */
export function UpdateBanner() {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const current = Constants.expoConfig?.version ?? '0.0.0';
    fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`)
      .then((r) => (r.ok ? r.json() : null))
      .then((rel) => {
        if (rel?.tag_name && isNewer(rel.tag_name, current)) setUrl(rel.html_url);
      })
      .catch(() => {});
  }, []);
  if (!url) return null;
  return (
    <Pressable
      onPress={() => Linking.openURL(url)}
      style={{ backgroundColor: colors.lilacSoft, borderRadius: radius.card, padding: 14 }}
    >
      <T style={{ color: colors.lilac }}>✨ יש גרסה חדשה של האפליקציה. לחיצה להורדה.</T>
    </Pressable>
  );
}
