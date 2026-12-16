import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { Modal, Platform, Pressable, View } from 'react-native';
import type { Task } from '../lib/types';
import { colors, radius } from '../theme';
import { Baby, onesieColor } from './Baby';
import { T } from './T';

/** After a hand-in: the baby drinks its bottle, burps, and falls asleep. */
export function FeedingOverlay({ tasks, onDone }: { tasks: Task[]; onDone: () => void }) {
  const [phase, setPhase] = useState<'feeding' | 'asleep'>('feeding');
  const task = tasks[0];
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    if (!task) return;
    setPhase('feeding');
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    const a = setTimeout(() => setPhase('asleep'), 1600);
    const b = setTimeout(() => done.current(), 3600);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, [task]);

  if (!task) return null;
  const more = tasks.length - 1;
  return (
    <Modal transparent animationType="fade" visible onRequestClose={onDone}>
      <Pressable onPress={onDone} style={{ flex: 1, backgroundColor: 'rgba(91,58,41,0.35)', alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ backgroundColor: colors.bg, borderRadius: radius.card, padding: 26, alignItems: 'center', gap: 8, width: 300 }}>
          <Baby pose={phase} color={onesieColor(task.courseId)} size={170} />
          <T style={{ fontSize: 22 }}>{phase === 'feeding' ? 'יאמי! 🍼' : 'אחחח... שבע 😴'}</T>
          <T style={{ textAlign: 'center', color: colors.muted }}>
            התינוק של {task.courseName} קיבל את "{task.name}"
            {more > 0 ? ` (ועוד ${more})` : ''}
          </T>
        </View>
      </Pressable>
    </Modal>
  );
}
