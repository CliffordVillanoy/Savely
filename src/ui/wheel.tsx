import { useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from 'react';
import { StyleSheet, View, type FlatList } from 'react-native';
import Animated, {
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { tick } from './haptics';
import { Txt } from './text';

const ROW = 36;
export const WHEEL_HEIGHT = 216;

export type WheelHandle = { index: () => number; turnTo: (index: number) => void };

type Props = { ref: Ref<WheelHandle>; label: string; rows: readonly string[]; start: number; flex?: number };

/** An iOS wheel: rows on a drum, and the middle one is chosen. */
export function Wheel({ ref, label, rows, start, flex = 1 }: Props) {
  const list = useRef<FlatList<string>>(null);
  const offset = useSharedValue(start * ROW);
  const [index, setIndex] = useState(start);
  const still = useReducedMotion();
  // One stop per row, not snapToInterval: Android cuts that to whole pixels, and the error grows with every row.
  const stops = useMemo(() => rows.map((_, i) => i * ROW), [rows]);

  const nearest = () => Math.max(0, Math.min(rows.length - 1, Math.round(offset.get() / ROW)));
  const turnTo = (to: number) => list.current?.scrollToOffset({ offset: to * ROW, animated: !still });
  useImperativeHandle(ref, () => ({ index: nearest, turnTo }));

  // The list snaps by itself. This catches the times it does not, so a wheel never rests between two rows.
  const held = useSharedValue(false);
  const resting = useRef<ReturnType<typeof setTimeout>>(undefined);
  const settle = () => {
    clearTimeout(resting.current);
    resting.current = setTimeout(() => {
      if (!held.get() && Math.abs(offset.get() - nearest() * ROW) > 1) turnTo(nearest());
    }, 150);
  };
  useEffect(() => () => clearTimeout(resting.current), []);

  const onScroll = useAnimatedScrollHandler({
    onBeginDrag: () => {
      held.set(true);
    },
    onEndDrag: () => {
      held.set(false);
      scheduleOnRN(settle);
    },
    onScroll: (e) => {
      offset.set(e.contentOffset.y);
      scheduleOnRN(settle);
    },
  });
  // The index is only for screen readers. The drum itself is drawn from the offset.
  const passRow = (now: number) => {
    setIndex(now);
    tick();
  };
  useAnimatedReaction(
    () => Math.round(offset.get() / ROW),
    (now, before) => {
      if (before !== null && now !== before) scheduleOnRN(passRow, now);
    },
  );

  return (
    <View
      accessible
      role="slider"
      accessibilityLabel={label}
      accessibilityValue={{ text: rows[index] }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => {
        const to = nearest() + (e.nativeEvent.actionName === 'increment' ? 1 : -1);
        if (rows[to]) turnTo(to);
      }}
      style={{ flex }}
    >
      <Animated.FlatList
        ref={list}
        data={rows}
        keyExtractor={(_, i) => String(i)}
        renderItem={({ item, index: i }) => <Row text={item} index={i} offset={offset} />}
        getItemLayout={(_, i) => ({ length: ROW, offset: ROW * i, index: i })}
        initialScrollIndex={start}
        initialNumToRender={12}
        windowSize={5}
        onScroll={onScroll}
        scrollEventThrottle={16}
        snapToOffsets={stops}
        decelerationRate="fast"
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
        style={styles.drum}
        contentContainerStyle={styles.ends}
      />
    </View>
  );
}

function Row({ text, index, offset }: { text: string; index: number; offset: SharedValue<number> }) {
  const onDrum = useAnimatedStyle(() => {
    const away = index - offset.get() / ROW;
    const angle = away * 0.35;
    if (Math.abs(angle) > 1.5) return { opacity: 0, transform: [{ translateY: 0 }, { scaleY: 1 }] };
    return {
      opacity: Math.max(1 - Math.abs(away) * 0.27, 0.12),
      transform: [{ translateY: ROW * (Math.sin(angle) / 0.35 - away) }, { scaleY: Math.cos(angle) }],
    };
  });
  return (
    <Animated.View style={[styles.row, onDrum]}>
      <Txt size={22} line={ROW}>
        {text}
      </Txt>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  drum: { height: WHEEL_HEIGHT },
  ends: { paddingVertical: (WHEEL_HEIGHT - ROW) / 2 },
  row: { height: ROW, alignItems: 'center' },
});
