import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedStyle, useDerivedValue, withTiming } from 'react-native-reanimated';
import type { walletMonth } from '../../domain/wallet';
import { Amount } from '../../ui/amount';
import { Card, IconButton } from '../../ui/controls';
import { Icon } from '../../ui/icon';
import { Touch } from '../../ui/touch';
import { Txt } from '../../ui/text';
import { useColors, type Colors } from '../../ui/theme';
import { EyeButton } from './eye-button';
import { useMoney } from './use-money';

type Props = { totals: ReturnType<typeof walletMonth>; onAdd: () => void };
type Posted = Pick<Props['totals'], 'expenses' | 'savings'>;

const TURN = { duration: 400, easing: Easing.bezier(0.3, 0.7, 0.3, 1) };

/** The big card on Wallet. Its back shows the balance breakdown. */
export function TotalCard({ totals, posted, onAdd }: Props & { posted: Posted }) {
  const carry = totals.hasEarlier;
  const scheduled = totals.expenses - posted.expenses + totals.savings - posted.savings;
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
    <View style={{ height: flipped ? (carry ? 253 : 220) + (scheduled ? 33 : 0) : (carry ? 164 : 126) }}>
      <Animated.View {...only(!flipped)} style={[StyleSheet.absoluteFill, front]}>
        <Front totals={totals} onAdd={onAdd} />
        <IconButton icon="flip" size={20} label="Show breakdown" onPress={() => setFlipped(true)} style={styles.flip} />
      </Animated.View>
      <Animated.View {...only(flipped)} style={[StyleSheet.absoluteFill, back]}>
        <Back totals={totals} posted={posted} scheduled={scheduled} />
        <IconButton icon="flip" size={20} label="Show available balance" onPress={() => setFlipped(false)} style={styles.flip} />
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
  const { fixed, spoken, hidden } = useMoney();
  const colors = useColors();
  const balance = totals.overspent || totals.extra;
  const color = carryColor(totals.carriedOver, hidden);
  return (
    <Card style={styles.front}>
      <View style={styles.label}>
        <Txt size={15} line={20} color="label">Available Balance</Txt>
        <EyeButton />
      </View>
      <View style={styles.total}>
        <Amount text={fixed(balance)} spoken={spoken} size={44} line={54} roll smallDecimals
          color={balance < 0 && !hidden ? 'red' : 'ink'} style={styles.fill} />
        <Touch role="button" accessibilityLabel="Add entry" hitSlop={2} onPress={onAdd}
          style={[styles.add, { backgroundColor: colors.ink }]}>
          <Icon name="add" size={16} color="onInk" />
          <Txt size={15} weight={600} color="onInk">Add</Txt>
        </Touch>
      </View>
      {totals.hasEarlier && (
        <View style={styles.carry}>
          <Txt size={15} color={color}>Carried over</Txt>
          <Txt size={15} weight={600} color={color} numberOfLines={1} adjustsFontSizeToFit
            accessibilityLabel={spoken} style={{ flexShrink: 1 }}>{fixed(totals.carriedOver, '+')}</Txt>
        </View>
      )}
    </Card>
  );
}

const carryColor = (cents: number, hidden: boolean) =>
  hidden || !cents ? 'label' : cents < 0 ? 'red' : 'goal';

function Back({ totals, posted, scheduled }: { totals: Props['totals']; posted: Posted; scheduled: number }) {
  const colors = useColors();
  const { fixed, hidden } = useMoney();
  const over = totals.overspent < 0 && !hidden;
  return (
    <Card style={styles.fill}>
      <Txt weight={600} color="label" style={{ marginBottom: 15 }}>Breakdown</Txt>
      <Line name="Monthly budget" amount={fixed(totals.budget)} />
      {totals.hasEarlier && <Line name="Carried over" amount={fixed(totals.carriedOver, '+')} color={carryColor(totals.carriedOver, hidden)} />}
      <Line name="Savings" amount={fixed(posted.savings, '+')} color={hidden ? 'ink' : 'goal'} />
      <Line name="Expenses" amount={fixed(posted.expenses, '−')} color={hidden ? 'ink' : 'expenses'} />
      {!!scheduled && <Line name="Future entries" amount={fixed(scheduled, '−')} />}
      <View style={{ height: 1, marginTop: 5, backgroundColor: colors.line, opacity: 0.55 }} />
      <Line name={over ? 'Overspent' : 'Available Balance'} amount={fixed(totals.overspent || totals.extra)}
        color={over ? 'red' : 'ink'} bold />
    </Card>
  );
}

function Line({ name, amount, color = 'ink', bold }: { name: string; amount: string; color?: keyof Colors; bold?: boolean }) {
  const { spoken } = useMoney();
  const weight = bold ? 700 : 400;
  return (
    <View accessible accessibilityLabel={`${name}, ${spoken ?? amount}`} style={[styles.line, bold && { height: 44 }]}>
      <Txt color={color} weight={weight}>{name}</Txt>
      <Txt color={color} weight={weight} style={{ flexShrink: 1 }} adjustsFontSizeToFit numberOfLines={1}>{amount}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  flip: { position: 'absolute', top: 5, right: 5 },
  front: { flex: 1, justifyContent: 'space-between' },
  label: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 22 },
  total: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  add: { flexDirection: 'row', gap: 5, alignItems: 'center', justifyContent: 'center', width: 75, height: 40, borderRadius: 22 },
  carry: { flexDirection: 'row', gap: 7, alignItems: 'center' },
  line: { height: 33, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
});
