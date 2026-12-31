import { useEffect, useState } from 'react';
import { PixelRatio, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Txt } from './text';
import { SETTLE, type Colors } from './theme';

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

type Props = {
  text: string;
  /** Paired amounts use the same measuring text so their digits scale together. */
  fitText?: string;
  size?: number;
  line?: number;
  weight?: 400 | 700;
  color?: keyof Colors;
  /** Digits slide from their old value to the new one. The first amount is simply there. */
  roll?: boolean;
  smallDecimals?: boolean;
  center?: boolean;
  end?: boolean;
  /** What a screen reader says, when it is not the text itself. */
  spoken?: string;
  style?: StyleProp<ViewStyle>;
};

/** An amount that shrinks to fit its box. It is never cut off. */
export function Amount({ text, fitText = text, size = 22, line = 28, weight = 700, color = 'ink', roll, smallDecimals, center, end, spoken, style }: Props) {
  const [room, setRoom] = useState(0);
  const [natural, setNatural] = useState(0);
  const [first, setFirst] = useState<string | null>(text);
  if (first !== null && first !== text) setFirst(null);
  const needed = natural + 1; // phones round text widths, and one pixel short already cuts it off
  const scale = room && needed > room ? room / needed : 1;
  // Rounded down to a tenth, so rounding never pushes the text past its box.
  const fitted = scale < 1 ? Math.floor(size * scale * 10) / 10 : size;
  const spacing = size > 30 ? -0.034 : size > 20 ? -0.018 : 0;
  const textStyle = { size: fitted, line, weight, color, style: { letterSpacing: fitted * spacing } } as const;

  const decimal = smallDecimals ? text.indexOf('.') : -1;
  const isDecimal = (i: number) => decimal >= 0 && i >= decimal;
  const decimals = {
    ...textStyle, size: fitted * 24 / 44, color: color === 'red' ? 'red' : 'label',
    style: { transform: [{ translateY: fitted * 0.17 }] },
  } as const;
  const partStyle = (i: number) => isDecimal(i) ? decimals : textStyle;
  return (
    <View
      accessible
      accessibilityLabel={spoken ?? text}
      onLayout={(e) => setRoom(e.nativeEvent.layout.width)}
      style={[{ height: line, overflow: 'hidden' }, style]}
    >
      <View style={styles.ruler} pointerEvents="none" aria-hidden>
        <View style={styles.row} onLayout={(e) => setNatural(e.nativeEvent.layout.width)}>
          {/* Digits that slide are drawn one by one, which is a little wider than the whole text. */}
          {(roll ? [...fitText] : [fitText]).map((part, i) => (
            <Txt key={i} size={isDecimal(i) ? size * 24 / 44 : size} line={line} weight={weight}
              style={{ letterSpacing: isDecimal(i) ? 0 : size * spacing }}>
              {part}
            </Txt>
          ))}
        </View>
      </View>
      <View style={[styles.row, center && styles.center, end && styles.end]}>
        {roll ? (
          // Keyed from the right, so a digit keeps its column when the amount gets longer.
          [...text].map((char, i) =>
            char >= '0' && char <= '9' ? (
              <Digit key={text.length - i} value={Number(char)} from={text === first ? Number(char) : 0} line={line} text={partStyle(i)} />
            ) : (
              <Txt key={`${text.length - i}${char}`} {...partStyle(i)}>
                {char}
              </Txt>
            ),
          )
        ) : (
          <Txt numberOfLines={1} {...textStyle}>
            {text}
          </Txt>
        )}
      </View>
    </View>
  );
}

type DigitProps = { value: number; from: number; line: number; text: object };

function Digit({ value, from, line, text }: DigitProps) {
  // Match the scroll step to each row's physical height so rounding can't accumulate by digit 9.
  const step = PixelRatio.roundToNearestPixel(line);
  const shown = useSharedValue(from);
  useEffect(() => {
    shown.set(withTiming(value, { duration: 400, easing: SETTLE }));
  }, [value, shown]);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: -shown.get() * step }] }));
  return (
    <View style={{ height: line, overflow: 'hidden' }}>
      <Animated.View style={slide}>
        {DIGITS.map((digit) => (
          <View key={digit} style={{ height: step }}>
            <Txt {...text}>{digit}</Txt>
          </View>
        ))}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Wider than any amount, so the hidden copy is measured at its natural width.
  ruler: { position: 'absolute', width: 2000, flexDirection: 'row', opacity: 0 },
  row: { flexDirection: 'row' },
  center: { justifyContent: 'center' },
  end: { justifyContent: 'flex-end' },
});
