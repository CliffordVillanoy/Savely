import { Text, type TextProps } from 'react-native';
import { useColors, type Colors } from './theme';

export const FONT = {
  400: 'Inter_400Regular',
  500: 'Inter_500Medium',
  600: 'Inter_600SemiBold',
  700: 'Inter_700Bold',
} as const;

type Props = TextProps & { size?: number; line?: number; weight?: keyof typeof FONT; color?: keyof Colors };

/** A line below an amount. Red when it says why the amount is not possible. */
export const Hint = ({ children, problem }: { children: string; problem?: boolean }) => (
  <Txt size={15} line={20} weight={500} color={problem ? 'red' : 'label'} accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>
    {children}
  </Txt>
);

/** Small gray text below a card. */
export const Note = ({ children }: { children: string }) => (
  <Txt size={13} line={18} color="label" style={{ paddingHorizontal: 16 }}>
    {children}
  </Txt>
);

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
