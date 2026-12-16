import '../lib/background';
import { useFonts, VarelaRound_400Regular } from '@expo-google-fonts/varela-round';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { I18nManager, Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { registerBackgroundSync } from '../lib/background';
import { AppStoreProvider } from '../lib/store';
import { colors } from '../theme';

// Hebrew app: right-to-left everywhere.
if (Platform.OS === 'web') {
  if (typeof document !== 'undefined') {
    document.documentElement.dir = 'rtl';
    document.documentElement.lang = 'he';
  }
} else if (!I18nManager.isRTL) {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(true);
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ VarelaRound_400Regular });
  useEffect(() => {
    registerBackgroundSync();
  }, []);
  if (!fontsLoaded) return null;
  return (
    <SafeAreaProvider>
      <AppStoreProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.bg },
          }}
        />
      </AppStoreProvider>
    </SafeAreaProvider>
  );
}
