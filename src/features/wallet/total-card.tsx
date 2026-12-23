import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useDerivedValue, withTiming } from 'react-native-reanimated';
import type { walletMonth } from '../../domain/wallet';
import { Amount } from '../../ui/amount';
import { Card, IconButton, Pill } from '../../ui/controls';
import { Stat } from '../../ui/stat';
import { Txt } from '../../ui/text';
import { SETTLE, useColors, type Colors } from '../../ui/theme';
import { EyeButton } from './eye-button';
import { useMoney } from './use-money';

type Props = { totals: ReturnType<typeof walletMonth>; onAdd: () => void };

const TURN = { duration: 500, easing: Easing.bezier(0.3, 0.7, 0.3, 1) };

/** The big card on Wallet. Its back shows how Extra adds up. */
export function TotalCard({ totals, onAdd }: Props) {
  const [flipped, setFlipped] = useState(false);
  const turn = useDerivedValue(() => withTiming(flipped ? 1 : 0, TURN));
  // Each side is also made invisible past the edge, because Android does not always hide a turned view.
  const front = useAnimatedStyle(() => ({
    opacity: turn.get() < 0.5 ? 1 : 0,
    transform: [{ perspective: 1200 }, { rotateY: `${interpolate(turn.get(), [0, 1], [0, 180])}deg` }],
  }));
  const back = useAnimatedStyle(() => ({
    opacity: turn.get() < 0.5 ? 0 : 1,
    transform: [{ perspective: 1200 }, { rotateY: `${interpolate(turn.get(), [0, 1], [180, 360])}deg` }],
  }));
  return (
    <View style={styles.card}>
      <Animated.View {...only(!flipped)} style={[StyleSheet.absoluteFill, front]}>
        <Front totals={totals} onAdd={onAdd} />
        <IconButton icon="flip" label="Show how Extra adds up" onPress={() => setFlipped(true)} style={styles.flip} />
      </Animated.View>
      <Animated.View {...only(flipped)} style={[StyleSheet.absoluteFill, back]}>
        <Back totals={totals} />
        <IconButton icon="flip" label="Show total amount" onPress={() => setFlipped(false)} style={styles.flip} />
      </Animated.View>
    </View>
  );
}

/** Touch and screen readers reach only the side that faces the user. */
const only = (facing: boolean) =>
  ({
    pointerEvents: facing ? 'auto' : 'none',
    importantForAccessibility: facing ? 'auto' : 'no-hide-descendants',
    accessibilityElementsHidden: !facing,
  }) as const;

function Front({ totals, onAdd }: Props) {
  const { money, spoken } = useMoney();
  return (
    <Card style={styles.front}>
      <View style={styles.label}>
        <Txt size={15} line={20} color="label">
          Total amount
        </Txt>
        <EyeButton />
      </View>
      <View style={styles.total}>
        <Amount text={money(totals.total)} spoken={spoken} size={44} line={53} roll style={styles.fill} />
        <Pill title="Add" label="Add entry" onPress={onAdd} />
      </View>
      <SplitBar totals={totals} />
      <View style={styles.pair}>
        <Stat name="Savings" nameColor="savings" color="savings" text={money(totals.savings)} spoken={spoken} />
        <Stat name="Expenses" nameColor="expenses" color="expenses" text={money(totals.expenses)} spoken={spoken} />
      </View>
    </Card>
  );
}

function SplitBar({ totals }: { totals: Props['totals'] }) {
  const { hidden } = useMoney();
  const { savings, expenses, extra } = totals;
  const all = hidden ? 0 : savings + expenses + extra;
  const share = (cents: number) => (all ? cents / all : 0);
  return (
    <View style={styles.split} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Part share={share(savings)} color="savings" />
      <Part share={share(expenses)} color="expenses" />
      <Part share={all ? share(extra) : 1} color="track" />
    </View>
  );
}

function Part({ share, color }: { share: number; color: keyof Colors }) {
  const colors = useColors();
  const grow = useAnimatedStyle(() => ({ flexGrow: withTiming(share, { duration: 500, easing: SETTLE }) }));
  // An empty part would still leave a gap.
  return <Animated.View style={[!share && styles.gone, { backgroundColor: colors[color] }, grow]} />;
}

function Back({ totals }: { totals: Props['totals'] }) {
  const colors = useColors();
  const { money, hidden } = useMoney();
  const over = totals.overspent < 0 && !hidden; // a color or a word must not give a hidden amount away
  const plus = totals.carriedOver >= 0 && !hidden ? '+' : '';
  return (
    <Card style={styles.back}>
      <Txt size={15} line={20} color="label" style={styles.backTitle}>
        How Extra adds up
      </Txt>
      <Line name="Monthly budget" amount={money(totals.budget)} />
      <Line
        name="Carried over"
        amount={plus + money(totals.carriedOver)}
        amountColor={totals.carriedOver < 0 && !hidden ? 'red' : 'ink'}
      />
      <Line name="Savings" amount={money(-totals.savings)} color="savings" />
      <Line name="Expenses" amount={money(-totals.expenses)} color="expenses" />
      <View style={[styles.rule, { backgroundColor: colors.line }]} />
      <Line
        name={over ? 'Overspent' : 'Extra'}
        amount={money(totals.overspent || totals.extra)}
        amountColor={over ? 'red' : 'ink'}
        weight={600}
      />
    </Card>
  );
}

type LineProps = { name: string; amount: string; color?: keyof Colors; amountColor?: keyof Colors; weight?: 400 | 600 };

function Line({ name, amount, color = 'ink', amountColor = color, weight }: LineProps) {
  const { spoken } = useMoney();
  return (
    <View accessible accessibilityLabel={`${name}, ${spoken ?? amount}`} style={styles.line}>
      <Txt color={color} weight={weight}>
        {name}
      </Txt>
      <Txt color={amountColor} weight={weight}>
        {amount}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { height: 262 },
  fill: { flex: 1 },
  flip: { position: 'absolute', top: 6, right: 6 },
  front: { flex: 1, justifyContent: 'space-between' },
  label: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 20 },
  total: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  split: { flexDirection: 'row', height: 16, borderRadius: 8, overflow: 'hidden', gap: 2 },
  gone: { display: 'none' },
  pair: { flexDirection: 'row', gap: 12 },
  back: { flex: 1, justifyContent: 'space-between' },
  backTitle: { marginBottom: 6 },
  rule: { height: 1 },
  line: { flexDirection: 'row', justifyContent: 'space-between' },
});
