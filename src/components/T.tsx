import { Text, type TextProps } from 'react-native';
import { colors, font } from '../theme';

/** App text: rounded font, warm ink colour. */
export function T({ style, ...props }: TextProps) {
  return <Text {...props} style={[{ fontFamily: font, color: colors.ink, fontSize: 15 }, style]} />;
}
