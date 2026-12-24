import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { BACKSPACE, centsToInput, formatInput, inputToCents, pressKey } from '../../domain/amount-input';
import { monthOf, today } from '../../domain/date';
import { goalLeft, moveProblem, type Goal } from '../../domain/goal';
import { formatPeso } from '../../domain/money';
import { walletMonth } from '../../domain/wallet';
import { useWallet } from '../../state/wallet';
import { Amount } from '../../ui/amount';
import { Fields } from '../../ui/fields';
import { tick } from '../../ui/haptics';
import { Icon } from '../../ui/icon';
import { NumberPad } from '../../ui/number-pad';
import { Sheet, type SheetHandle } from '../../ui/sheet';
import { Hint, Txt } from '../../ui/text';
import { Touch } from '../../ui/touch';

const ROW = 54;
const REST = 570; // the height of everything but the goals

/** Moves Extra to a goal. It counts as savings in Wallet and in the goal. */
export function MoveSheet({ onClosed }: { onClosed: () => void }) {
  const { entries, goals: allGoals, moveToGoal } = useWallet();
  const { height } = useWindowDimensions();
  const sheet = useRef<SheetHandle>(null);
  // Kept as they were, so nothing jumps while the sheet slides away after "Move".
  const [{ extra, goals }] = useState(() => ({
    extra: walletMonth(entries, monthOf(today())).extra,
    goals: allGoals.filter((goal) => goalLeft(goal) > 0),
  }));
  const filledIn = (goal: Goal) => centsToInput(Math.min(extra, goalLeft(goal)));
  const [goal, setGoal] = useState(goals[0]);
  const [input, setInput] = useState(() => filledIn(goals[0]));
  const [typed, setTyped] = useState(false);

  const cents = inputToCents(input);
  const problem = moveProblem(cents, { extra, goal });
  const room = Math.max(height - REST, ROW * 1.5);

  return (
    <Sheet
      ref={sheet}
      title="Move Extra"
      action="Move"
      actionDisabled={!cents || !!problem}
      onAction={() => sheet.current?.store(() => moveToGoal(goal, cents), 'The money could not be moved.')}
      unsaved={typed && 'Discard this amount?'}
      pullContent={goals.length * ROW <= room} // or else the goals scroll
      onClosed={onClosed}
    >
      <View style={styles.amount}>
        <Amount text={formatInput(input)} size={56} line={68} center color={input ? 'ink' : 'zero'} />
        <Hint problem={!!problem}>{problem || `${formatPeso(extra - cents)} Extra stays in Wallet`}</Hint>
      </View>
      <ScrollView style={[styles.goals, { maxHeight: room }]} bounces={false}>
        <View role="radiogroup" accessibilityLabel="Goal">
          <Fields>
            {goals.map((one) => (
              <Touch
                key={one.id}
                role="radio"
                aria-checked={one === goal}
                accessibilityLabel={`${one.name}, ${formatPeso(goalLeft(one))} left`}
                onPress={() => {
                  tick();
                  setGoal(one);
                  if (!typed) setInput(filledIn(one));
                }}
                style={styles.goal}
              >
                <Txt numberOfLines={1} style={styles.name}>
                  {one.name}
                </Txt>
                <Txt size={15} line={20} color="label">
                  {formatPeso(goalLeft(one))} left
                </Txt>
                <View style={one !== goal && styles.unpicked}>
                  <Icon name="check" />
                </View>
              </Touch>
            ))}
          </Fields>
        </View>
      </ScrollView>
      <NumberPad
        onKey={(key) => {
          // The first digit replaces the amount that was filled in.
          setInput((now) => pressKey(typed || key === BACKSPACE ? now : '', key));
          setTyped(true);
        }}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  amount: { paddingTop: 14, paddingBottom: 8, gap: 4 },
  goals: { flexGrow: 0, borderRadius: 20 },
  goal: { height: ROW, flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { flex: 1 },
  unpicked: { opacity: 0 },
});
