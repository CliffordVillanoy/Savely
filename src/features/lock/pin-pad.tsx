import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  LinearTransition,
  SlideInDown,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BACKSPACE } from '../../domain/amount-input';
import { PIN_LENGTH } from '../../domain/pin';
import { Icon } from '../../ui/icon';
import { Mark, Padlock } from '../../ui/mark';
import { NumberPad } from '../../ui/number-pad';
import { Txt } from '../../ui/text';
import { SLIDE, useColors } from '../../ui/theme';
import { Touch } from '../../ui/touch';

const TIP = 'Tap the numbers to enter your PIN';
const HOP = 450;
const HOP_GAP = 90;
const HOPS = HOP + HOP_GAP * (PIN_LENGTH - 1);
const OPENING = LinearTransition.duration(350).easing(SLIDE); // the logo moves up and gets smaller

// With "Remove animations" on, Reanimated goes straight to the end, where everything is at rest.
const swing = (size: number, duration: number) =>
  withSequence(...[-size, size, -size, size, 0].map((to) => withTiming(to, { duration })));

type Props = {
  title: string;
  /** Gets the four digits. Gives back a text when they are wrong, empty when that is told elsewhere. */
  onCode: (code: string) => Promise<string | void>;
  /** Seconds until the next try. */
  wait?: number;
  /** The last PIN was wrong: the circles are red. */
  wrong?: boolean;
  onCancel?: () => void;
  onForgot?: () => void;
  /** Starts with the logo and a "PIN" button, which brings in the number pad. For unlocking Savely. */
  gate?: boolean;
};

/** The full screen on which a PIN is typed. */
export function PinPad({ title, onCode, wait = 0, wrong = false, onCancel, onForgot, gate = false }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const typed = useRef(''); // fast taps must not wait for the next drawing
  const [count, setCount] = useState(0);
  const [message, setMessage] = useState('');
  const shift = useSharedValue(0);
  const shake = useAnimatedStyle(() => ({ transform: [{ translateX: shift.get() }] }));
  const turn = useSharedValue(0);
  const wiggle = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get()}deg` }] }));
  const hop = useSharedValue(0);
  const red = wrong || wait > 0;
  const [closed, setClosed] = useState(gate);

  const show = (digits: string) => {
    typed.current = digits;
    setCount(digits.length);
  };
  const press = (key: string) => {
    if (typed.current.length === PIN_LENGTH) return; // it is being checked
    if (key === BACKSPACE) return show(typed.current.slice(0, -1));
    show(typed.current + key);
    setMessage('');
    if (typed.current.length === PIN_LENGTH) setTimeout(check, 200); // so the last dot shows
  };
  const check = async () => {
    let problem: string | void;
    try {
      problem = await onCode(typed.current);
    } catch {
      problem = 'That didn’t work. Try again.';
    }
    show('');
    if (problem === undefined) return;
    setMessage(problem);
    shift.set(swing(10, 80));
  };
  /** The lock opens nothing. It points to the numbers. */
  const nudge = () => {
    setMessage(TIP);
    turn.set(swing(8, 100));
    hop.set(0);
    hop.set(withTiming(HOPS, { duration: HOPS, easing: Easing.linear }));
  };

  // The lock screen is centered, so it has the same room above and below.
  const screen = [
    styles.screen,
    gate && styles.middle,
    { backgroundColor: colors.bg, paddingTop: insets.top, paddingBottom: insets.bottom + (gate ? 0 : 12) },
  ];
  const mark = gate && (
    <Animated.View layout={OPENING} style={closed ? styles.bigMark : styles.smallMark}>
      <Mark size="100%" />
    </Animated.View>
  );
  const forgot = onForgot && (
    <Touch role="button" onPress={onForgot} style={[styles.forgot, closed && styles.forgotAtDoor]}>
      <Txt weight={500}>Forgot PIN?</Txt>
    </Touch>
  );
  if (closed) {
    return (
      <View style={screen}>
        {mark}
        <Touch
          role="button"
          accessibilityLabel="Enter PIN"
          onPress={() => setClosed(false)}
          style={[styles.enter, { backgroundColor: colors.pinButton }]}
        >
          <Icon name="pin" size={36} color="onInk" />
        </Touch>
        <Txt size={15} line={20} weight={600} importantForAccessibility="no" style={styles.caption}>
          PIN
        </Txt>
        {forgot}
      </View>
    );
  }
  return (
    <View style={screen}>
      {gate ? (
        mark
      ) : (
        <Touch
          role="button"
          accessibilityLabel="Locked. Show how to open"
          disabled={wait > 0}
          onPress={nudge}
          style={styles.lock}
        >
          <Animated.View style={wiggle}>
            <Padlock />
          </Animated.View>
        </Touch>
      )}
      <Txt size={22} line={28} weight={600} role="heading">
        {title}
      </Txt>
      <Animated.View
        accessible
        accessibilityLabel={`${count} of ${PIN_LENGTH} digits`}
        accessibilityLiveRegion="polite"
        style={[styles.dots, shake]}
      >
        {Array.from({ length: PIN_LENGTH }, (_, i) => (
          <Dot key={i} index={i} filled={red || i < count} color={red ? colors.red : colors.ink} hop={hop} />
        ))}
      </Animated.View>
      <Txt
        size={15}
        line={20}
        color={message === TIP ? 'label' : 'red'}
        accessibilityLiveRegion="polite"
        style={styles.message}
      >
        {wait ? `Too many tries. Wait ${wait} ${wait === 1 ? 'second' : 'seconds'}.` : message}
      </Txt>
      <Animated.View entering={gate ? SlideInDown.duration(350).easing(SLIDE) : undefined} style={styles.pad}>
        <NumberPad noPoint noDelete={!count} disabled={wait > 0} onKey={press} />
      </Animated.View>
      {forgot}
      {onCancel && (
        <Touch role="button" onPress={onCancel} style={[styles.cancel, { top: insets.top + 10 }]}>
          <Txt>Cancel</Txt>
        </Touch>
      )}
    </View>
  );
}

type DotProps = { index: number; filled: boolean; color: string; hop: SharedValue<number> };

/** One circle. They hop one after the other. */
function Dot({ index, filled, color, hop }: DotProps) {
  const jump = useAnimatedStyle(() => {
    const part = Math.min(Math.max((hop.get() - index * HOP_GAP) / HOP, 0), 1);
    const up = Math.sin(Math.PI * part);
    return { transform: [{ translateY: -9 * up }, { scale: 1 + 0.25 * up }] };
  });
  return <Animated.View style={[styles.dot, { borderColor: color }, filled && { backgroundColor: color }, jump]} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center' },
  lock: { marginTop: 62, marginBottom: 28 },
  middle: { justifyContent: 'center' },
  bigMark: { width: 288, height: 288, flexShrink: 1 },
  smallMark: { width: 200, height: 200, marginTop: -8, marginBottom: -12 }, // the drawing has room around it
  enter: { width: 76, height: 76, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  caption: { marginTop: 8 },
  forgotAtDoor: { marginTop: 24 },
  dots: { flexDirection: 'row', gap: 20, marginTop: 22, marginBottom: 14 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2 },
  message: { minHeight: 20 }, // the keys must not move when it appears
  pad: { alignSelf: 'stretch', flexShrink: 1, marginTop: 20, paddingHorizontal: 16 },
  forgot: { height: 44, marginTop: 12, paddingHorizontal: 16, justifyContent: 'center' },
  cancel: { position: 'absolute', left: 16, height: 44, paddingHorizontal: 8, justifyContent: 'center' },
});
