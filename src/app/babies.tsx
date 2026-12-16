import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Baby, type BabyPose } from '../components/Baby';
import { T } from '../components/T';
import { MOOD_LABELS } from '../lib/mood';
import { colors, radius } from '../theme';

const ROWS: { pose: BabyPose; when: string; color: string }[] = [
  { pose: 'playing', when: 'יותר מ-7 ימים', color: '#8EC5FF' },
  { pose: 'peckish', when: '3 עד 7 ימים', color: '#B8E986' },
  { pose: 'hungry', when: '1 עד 3 ימים', color: '#FFD580' },
  { pose: 'crying', when: 'פחות מ-24 שעות', color: '#C7B3FF' },
  { pose: 'tantrum', when: 'פחות מ-3 שעות', color: '#FFA987' },
  { pose: 'rage', when: 'המועד עבר, עוד אפשר להגיש', color: '#FFB3C7' },
  { pose: 'feeding', when: 'ברגע ההגשה', color: '#7FDBDA' },
  { pose: 'asleep', when: 'הוגש', color: '#A0C4FF' },
  { pose: 'sad', when: 'נסגר בלי הגשה', color: '#D8CFC8' },
];

/** Every mood side by side: the legend for students and a design check for us. */
export default function Babies() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, maxWidth: 640, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <T style={{ fontSize: 26 }}>הכירו את התינוקות</T>
          <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} hitSlop={10}>
            <T style={{ fontSize: 16, color: colors.accent }}>חזרה</T>
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center' }}>
          {ROWS.map((r) => (
            <View
              key={r.pose}
              style={{ backgroundColor: colors.card, borderRadius: radius.card, padding: 12, alignItems: 'center', width: 180, gap: 4 }}
            >
              <Baby pose={r.pose} color={r.color} size={130} />
              <T style={{ fontSize: 16 }}>{r.pose === 'feeding' ? 'אוכל!' : MOOD_LABELS[r.pose]}</T>
              <T style={{ color: colors.muted, fontSize: 13, textAlign: 'center' }}>{r.when}</T>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
