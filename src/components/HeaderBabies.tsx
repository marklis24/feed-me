import { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import { isPast } from '../lib/calendar';
import { MOOD_LABELS, moodOf, timeLeftLabel } from '../lib/mood';
import type { Mood, Task } from '../lib/types';
import { colors } from '../theme';
import { Baby, onesieColor, useReduceMotion } from './Baby';
import { T } from './T';

/**
 * A short one-off act when a baby is picked: angry ones wail and wiggle, sleepy ones sink into sleep,
 * happy ones hop. Then the baby's normal loop takes over.
 */
function useEntrance(mood: Mood, faded: boolean) {
  const reduce = useReduceMotion();
  const pop = useRef(new Animated.Value(0)).current;
  const act = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    pop.setValue(reduce ? 1 : 0);
    act.setValue(0);
    if (reduce) return;
    const wiggle = ['hungry', 'crying', 'tantrum', 'rage'].includes(mood) && !faded;
    const steps = wiggle ? 6 : 1;
    const anim = Animated.parallel([
      Animated.spring(pop, { toValue: 1, friction: 5, tension: 120, useNativeDriver: true }),
      wiggle
        ? Animated.sequence(
            Array.from({ length: steps }, (_, i) =>
              Animated.timing(act, { toValue: i % 2 ? -1 : 1, duration: 70, useNativeDriver: true }),
            ).concat(Animated.timing(act, { toValue: 0, duration: 70, useNativeDriver: true })),
          )
        : Animated.sequence([
            Animated.timing(act, { toValue: 1, duration: 450, easing: Easing.out(Easing.quad), useNativeDriver: true }),
            Animated.timing(act, { toValue: 0, duration: 650, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          ]),
    ]);
    anim.start();
    return () => anim.stop();
  }, [mood, faded, reduce, pop, act]);

  const sleepy = mood === 'asleep' || mood === 'sad' || faded;
  const wiggle = ['hungry', 'crying', 'tantrum', 'rage'].includes(mood) && !faded;
  return [
    { scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) },
    wiggle
      ? { rotate: act.interpolate({ inputRange: [-1, 1], outputRange: ['-10deg', '10deg'] }) }
      : sleepy
        ? { rotate: act.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-9deg'] }) }
        : { translateY: act.interpolate({ inputRange: [0, 1], outputRange: [0, -18] }) },
    sleepy ? { translateY: act.interpolate({ inputRange: [0, 1], outputRange: [0, 6] }) } : { translateY: 0 },
  ];
}

function FocusedBaby({ task, now, size }: { task: Task; now: number; size: number }) {
  const mood = moodOf(task, now);
  const past = isPast(task, now);
  const transform = useEntrance(mood, past);
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: 4, minWidth: 0 }}>
      <Animated.View style={{ transform }}>
        <Baby pose={mood} color={onesieColor(task.courseId)} size={size} faded={past} />
      </Animated.View>
      <T style={{ fontSize: size > 100 ? 18 : 15, textAlign: 'center' }} numberOfLines={1}>
        {MOOD_LABELS[mood]}
      </T>
      <T style={{ color: colors.muted, fontSize: 13, textAlign: 'center' }} numberOfLines={2}>
        {task.courseName}
      </T>
      <T style={{ color: past ? colors.muted : colors.ink, fontSize: 13, textAlign: 'center' }} numberOfLines={1}>
        {task.name} · {timeLeftLabel(task.dueAt, now)}
      </T>
    </View>
  );
}

/** Babies the student tapped, sharing the header. */
export function HeaderBabies({ tasks, now, onClose }: { tasks: Task[]; now: number; onClose: () => void }) {
  const size = tasks.length === 1 ? 130 : tasks.length === 2 ? 100 : 76;
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
        {tasks.map((t) => (
          <FocusedBaby key={t.key} task={t} now={now} size={size} />
        ))}
      </View>
      <Pressable onPress={onClose} hitSlop={8} style={{ alignSelf: 'center' }}>
        <T style={{ color: colors.accent, fontSize: 13 }}>חזרה לתמונה הכללית</T>
      </Pressable>
    </View>
  );
}
