import { ActivityIndicator, Pressable, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius } from '../theme';
import { T } from './T';

export function Button({
  title,
  onPress,
  kind = 'primary',
  busy,
  disabled,
  style,
}: {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'soft' | 'danger';
  busy?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const bg = kind === 'primary' ? colors.accent : kind === 'danger' ? colors.dangerSoft : colors.accentSoft;
  const fg = kind === 'primary' ? '#fff' : kind === 'danger' ? colors.danger : colors.ink;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || busy}
      style={({ pressed }) => [
        {
          backgroundColor: bg,
          borderRadius: radius.pill,
          paddingVertical: 14,
          paddingHorizontal: 22,
          alignItems: 'center',
          opacity: disabled ? 0.5 : pressed ? 0.85 : 1,
        },
        style,
      ]}
    >
      {busy ? <ActivityIndicator color={fg} /> : <T style={{ color: fg, fontSize: 17 }}>{title}</T>}
    </Pressable>
  );
}
