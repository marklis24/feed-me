import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import type { Mood } from '../lib/types';

/** 'feeding' is the short moment between handing in and falling asleep. */
export type BabyPose = Mood | 'feeding';

const INK = '#5B3A29';
const TEAR = '#7EC8F2';

const SKIN: Record<BabyPose, string> = {
  playing: '#FFE0C7',
  peckish: '#FFE0C7',
  hungry: '#FFDCC2',
  crying: '#FFD0B8',
  tantrum: '#FFB8A3',
  rage: '#FF9C8A',
  asleep: '#FFE0C7',
  feeding: '#FFE0C7',
  sad: '#F2DCCB',
};

/** Pastel onesie per course, so the same course always gets the same baby. */
const ONESIES = ['#8EC5FF', '#FFB3C7', '#B8E986', '#FFD580', '#C7B3FF', '#7FDBDA', '#FFA987', '#A0C4FF'];
export function onesieColor(courseId: number): string {
  // FNV-1a over the digits: TAU course ids share their last digits, so a plain modulo repeats colours.
  let h = 0x811c9dc5;
  for (const ch of String(courseId)) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193);
  return ONESIES[(h >>> 0) % ONESIES.length];
}

function Eyes({ pose }: { pose: BabyPose }) {
  const L = 78;
  const R = 122;
  const Y = 86;
  switch (pose) {
    case 'playing':
      // happy ^ ^
      return (
        <G stroke={INK} strokeWidth={4} strokeLinecap="round" fill="none">
          <Path d={`M${L - 9} ${Y + 3} Q${L} ${Y - 9} ${L + 9} ${Y + 3}`} />
          <Path d={`M${R - 9} ${Y + 3} Q${R} ${Y - 9} ${R + 9} ${Y + 3}`} />
        </G>
      );
    case 'asleep':
    case 'feeding':
      // closed, content
      return (
        <G stroke={INK} strokeWidth={4} strokeLinecap="round" fill="none">
          <Path d={`M${L - 9} ${Y} Q${L} ${Y + 8} ${L + 9} ${Y}`} />
          <Path d={`M${R - 9} ${Y} Q${R} ${Y + 8} ${R + 9} ${Y}`} />
        </G>
      );
    case 'crying':
    case 'tantrum':
    case 'rage':
      // squeezed shut  > <
      return (
        <G stroke={INK} strokeWidth={4.5} strokeLinecap="round" fill="none">
          <Path d={`M${L - 10} ${Y - 6} L${L + 6} ${Y} L${L - 10} ${Y + 6}`} />
          <Path d={`M${R + 10} ${Y - 6} L${R - 6} ${Y} L${R + 10} ${Y + 6}`} />
        </G>
      );
    case 'sad':
      return (
        <G>
          <Ellipse cx={L} cy={Y + 2} rx={6} ry={7} fill={INK} />
          <Ellipse cx={R} cy={Y + 2} rx={6} ry={7} fill={INK} />
          <Circle cx={L + 2} cy={Y} r={2} fill="#fff" />
          <Circle cx={R + 2} cy={Y} r={2} fill="#fff" />
          <G stroke={INK} strokeWidth={3} strokeLinecap="round">
            <Path d={`M${L - 10} ${Y - 10} L${L + 6} ${Y - 16}`} />
            <Path d={`M${R + 10} ${Y - 10} L${R - 6} ${Y - 16}`} />
          </G>
        </G>
      );
    default: {
      // peckish / hungry: big round eyes, hungry ones look up and worry
      const up = pose === 'hungry' ? -3 : 0;
      return (
        <G>
          <Ellipse cx={L} cy={Y} rx={8} ry={10} fill={INK} />
          <Ellipse cx={R} cy={Y} rx={8} ry={10} fill={INK} />
          <Circle cx={L + 3} cy={Y - 4 + up} r={3.2} fill="#fff" />
          <Circle cx={R + 3} cy={Y - 4 + up} r={3.2} fill="#fff" />
          {pose === 'hungry' && (
            <G stroke={INK} strokeWidth={3} strokeLinecap="round">
              <Path d={`M${L - 10} ${Y - 14} L${L + 7} ${Y - 19}`} />
              <Path d={`M${R + 10} ${Y - 14} L${R - 7} ${Y - 19}`} />
            </G>
          )}
        </G>
      );
    }
  }
}

function Brows({ pose }: { pose: BabyPose }) {
  if (pose !== 'tantrum' && pose !== 'rage' && pose !== 'crying') return null;
  const w = pose === 'crying' ? 3.5 : 5;
  // angry brows slope down toward the nose; crying ones slope up
  const angry = pose !== 'crying';
  return (
    <G stroke={INK} strokeWidth={w} strokeLinecap="round">
      <Path d={angry ? 'M64 66 L90 74' : 'M66 74 L90 68'} />
      <Path d={angry ? 'M136 66 L110 74' : 'M134 74 L110 68'} />
    </G>
  );
}

function Mouth({ pose }: { pose: BabyPose }) {
  switch (pose) {
    case 'playing':
      return <Path d="M86 112 Q100 130 114 112 Z" fill="#E86A6A" stroke={INK} strokeWidth={3} strokeLinejoin="round" />;
    case 'asleep':
      return <Path d="M92 116 Q100 122 108 116" stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round" />;
    case 'feeding':
      return null; // the bottle covers it
    case 'peckish':
      // sucking a thumb
      return <Ellipse cx={100} cy={116} rx={6} ry={5} fill="#E86A6A" stroke={INK} strokeWidth={3} />;
    case 'hungry':
      // wobbly whimper
      return (
        <Path
          d="M86 120 Q90 114 94 120 Q98 126 102 120 Q106 114 110 120 Q113 124 115 121"
          stroke={INK}
          strokeWidth={3}
          fill="none"
          strokeLinecap="round"
        />
      );
    case 'crying':
      return (
        <G>
          <Path d="M84 124 Q100 104 116 124 Z" fill="#C2414B" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <Ellipse cx={100} cy={121} rx={6} ry={3} fill="#F28C9A" />
        </G>
      );
    case 'tantrum':
    case 'rage': {
      const big = pose === 'rage' ? 4 : 0;
      return (
        <G>
          <Ellipse cx={100} cy={122} rx={17 + big} ry={14 + big} fill="#A3273A" stroke={INK} strokeWidth={3} />
          <Ellipse cx={100} cy={129 + big} rx={9 + big / 2} ry={5} fill="#F28C9A" />
          <Rect x={92} y={108 - big} width={16} height={5} rx={2} fill="#fff" />
        </G>
      );
    }
    case 'sad':
      return <Path d="M88 124 Q100 112 112 124" stroke={INK} strokeWidth={3.5} fill="none" strokeLinecap="round" />;
  }
}

function Tears({ pose }: { pose: BabyPose }) {
  if (pose === 'sad') return <Path d="M74 98 Q70 108 74 112 Q78 108 74 98 Z" fill={TEAR} />;
  if (pose === 'hungry') return <Path d="M128 96 Q125 103 128 106 Q131 103 128 96 Z" fill={TEAR} />;
  if (pose !== 'crying' && pose !== 'tantrum' && pose !== 'rage') return null;
  // streams of tears running sideways
  return (
    <G fill={TEAR}>
      <Path d="M64 92 Q50 100 46 118 Q54 120 58 112 Q60 102 68 96 Z" />
      <Path d="M136 92 Q150 100 154 118 Q146 120 142 112 Q140 102 132 96 Z" />
      <Circle cx={42} cy={128} r={4} />
      <Circle cx={158} cy={128} r={4} />
    </G>
  );
}

function Extras({ pose }: { pose: BabyPose }) {
  switch (pose) {
    case 'asleep':
      return (
        <G>
          <SvgText x={150} y={44} fontSize={22} fontWeight="bold" fill="#8C7BD6">
            Z
          </SvgText>
          <SvgText x={166} y={26} fontSize={15} fontWeight="bold" fill="#8C7BD6">
            z
          </SvgText>
          {/* empty bottle lying next to the baby */}
          <G transform="translate(150 166) rotate(-70)">
            <Rect x={-9} y={-18} width={18} height={30} rx={6} fill="#F4FBFF" stroke={INK} strokeWidth={2.5} />
            <Rect x={-10} y={-24} width={20} height={7} rx={2} fill="#FFB3C7" stroke={INK} strokeWidth={2.5} />
            <Path d="M-4 -24 Q0 -36 4 -24 Z" fill="#FFD9A8" stroke={INK} strokeWidth={2.5} />
          </G>
        </G>
      );
    case 'feeding':
      return (
        <G transform="translate(100 118) rotate(-30)">
          <Path d="M-4 -2 Q0 -12 4 -2 Z" fill="#FFD9A8" stroke={INK} strokeWidth={2.5} />
          <Rect x={-10} y={-2} width={20} height={7} rx={2} fill="#FFB3C7" stroke={INK} strokeWidth={2.5} />
          <Rect x={-9} y={5} width={18} height={34} rx={6} fill="#FFFFFF" stroke={INK} strokeWidth={2.5} />
          <Rect x={-7} y={20} width={14} height={17} rx={4} fill="#FFF3D6" />
        </G>
      );
    case 'rage':
      // steam puffs
      return (
        <G fill="#fff" stroke="#C9B8B0" strokeWidth={2}>
          <Circle cx={34} cy={40} r={9} />
          <Circle cx={24} cy={28} r={6} />
          <Circle cx={166} cy={40} r={9} />
          <Circle cx={176} cy={28} r={6} />
        </G>
      );
    case 'tantrum':
      return (
        <G stroke="#E2574C" strokeWidth={3.5} strokeLinecap="round">
          <Path d="M150 34 L158 26 M158 34 L150 26" />
          <Path d="M40 34 L48 26 M48 34 L40 26" />
        </G>
      );
    case 'playing':
      // rattle
      return (
        <G transform="translate(162 132) rotate(25)">
          <Rect x={-3} y={0} width={6} height={26} rx={3} fill="#FFD580" stroke={INK} strokeWidth={2.5} />
          <Circle cx={0} cy={-6} r={11} fill="#FF9FB8" stroke={INK} strokeWidth={2.5} />
          <Circle cx={-3} cy={-9} r={3} fill="#fff" />
        </G>
      );
    default:
      return null;
  }
}

function Hands({ pose, skin }: { pose: BabyPose; skin: string }) {
  if (pose === 'tantrum' || pose === 'rage') {
    // fists up in the air
    return (
      <G fill={skin} stroke={INK} strokeWidth={3}>
        <Circle cx={30} cy={72} r={13} />
        <Circle cx={170} cy={72} r={13} />
        <Path d="M24 68 L34 68 M24 74 L34 74" stroke={INK} strokeWidth={2} />
        <Path d="M166 68 L176 68 M166 74 L176 74" stroke={INK} strokeWidth={2} />
      </G>
    );
  }
  if (pose === 'peckish') {
    return (
      <G fill={skin} stroke={INK} strokeWidth={3}>
        <Circle cx={60} cy={170} r={12} />
        <Path d="M106 130 Q118 150 122 168" stroke={skin} strokeWidth={16} strokeLinecap="round" fill="none" />
        <Ellipse cx={104} cy={122} rx={5} ry={8} />
      </G>
    );
  }
  if (pose === 'feeding') {
    return (
      <G fill={skin} stroke={INK} strokeWidth={3}>
        <Circle cx={92} cy={150} r={11} />
        <Circle cx={124} cy={142} r={11} />
      </G>
    );
  }
  return (
    <G fill={skin} stroke={INK} strokeWidth={3}>
      <Circle cx={58} cy={168} r={12} />
      <Circle cx={142} cy={168} r={12} />
    </G>
  );
}

const FADED_SKIN = '#E8E0D9';
const FADED_ONESIE = '#C9C0B8';

function BabyArt({ pose, color, faded }: { pose: BabyPose; color: string; faded?: boolean }) {
  const skin = faded ? FADED_SKIN : SKIN[pose];
  if (faded) color = FADED_ONESIE;
  const blush = pose === 'tantrum' || pose === 'rage' ? '#FF6B6B' : pose === 'sad' ? '#E8C4B4' : '#FFA8A8';
  const blushR = pose === 'tantrum' || pose === 'rage' ? 13 : 9;
  return (
    <Svg viewBox="0 0 200 200" width="100%" height="100%">
      {/* onesie */}
      <Path d="M42 200 Q44 150 100 146 Q156 150 158 200 Z" fill={color} stroke={INK} strokeWidth={3} />
      <Circle cx={100} cy={176} r={4} fill="#fff" stroke={INK} strokeWidth={2} />
      <Circle cx={100} cy={190} r={4} fill="#fff" stroke={INK} strokeWidth={2} />
      {/* ears */}
      <Circle cx={44} cy={94} r={13} fill={skin} stroke={INK} strokeWidth={3} />
      <Circle cx={156} cy={94} r={13} fill={skin} stroke={INK} strokeWidth={3} />
      {/* head */}
      <Circle cx={100} cy={92} r={58} fill={skin} stroke={INK} strokeWidth={3} />
      {/* hair curl */}
      <Path d="M96 36 Q90 18 104 16 Q116 16 112 28 Q108 34 102 28" fill="none" stroke={INK} strokeWidth={3.5} strokeLinecap="round" />
      <Circle cx={66} cy={108} r={blushR} fill={blush} opacity={0.6} />
      <Circle cx={134} cy={108} r={blushR} fill={blush} opacity={0.6} />
      <Brows pose={pose} />
      <Eyes pose={pose} />
      <Mouth pose={pose} />
      <Tears pose={pose} />
      <Hands pose={pose} skin={skin} />
      <Extras pose={pose} />
    </Svg>
  );
}

export function useReduceMotion(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => sub.remove();
  }, []);
  return reduce;
}

/** Calm babies breathe slowly; angry ones shake. Stops when the user asked the OS for less motion. */
/** `faded`: the deadline passed. Grey, half transparent and still, so it reads as history. */
export function Baby({
  pose,
  color = '#8EC5FF',
  size = 72,
  faded = false,
}: {
  pose: BabyPose;
  color?: string;
  size?: number;
  faded?: boolean;
}) {
  const reduce = useReduceMotion();
  const t = useRef(new Animated.Value(0)).current;
  const shaky = pose === 'tantrum' || pose === 'rage';

  useEffect(() => {
    t.setValue(0);
    if (reduce || faded) return;
    const period = pose === 'rage' ? 90 : pose === 'tantrum' ? 140 : pose === 'crying' ? 600 : pose === 'asleep' ? 2400 : 1400;
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(t, { toValue: 1, duration: period, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(t, { toValue: 0, duration: period, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [pose, reduce, faded, t]);

  const transform = shaky
    ? [{ translateX: t.interpolate({ inputRange: [0, 1], outputRange: [-size * 0.03, size * 0.03] }) }]
    : pose === 'crying'
      ? [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.025] }) }]
      : [{ scale: t.interpolate({ inputRange: [0, 1], outputRange: [1, 1.035] }) }];

  return (
    <Animated.View style={{ width: size, height: size, transform, opacity: faded ? 0.55 : 1 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <BabyArt pose={pose} color={color} faded={faded} />
    </Animated.View>
  );
}
