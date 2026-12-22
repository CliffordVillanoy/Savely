import { Text, type TextProps } from 'react-native';
import { useColors, type Colors } from './theme';

export const FONT = {
  400: 'Inter_400Regular',
  500: 'Inter_500Medium',
  600: 'Inter_600SemiBold',
  700: 'Inter_700Bold',
} as const;

type Props = TextProps & { size?: number; line?: number; weight?: keyof typeof FONT; color?: keyof Colors };

/** All text in the app: Inter, equal-width digits, and never scaled by the phone's text size. */
export function Txt({ size = 17, line = 22, weight = 400, color = 'ink', style, ...rest }: Props) {
  const colors = useColors();
  return (
    <Text
      allowFontScaling={false}
      style={[
        {
          fontFamily: FONT[weight],
          fontSize: size,
          lineHeight: line,
          color: colors[color],
          fontVariant: ['tabular-nums'],
          includeFontPadding: false,
        },
        style,
      ]}
      {...rest}
    />
  );
}
