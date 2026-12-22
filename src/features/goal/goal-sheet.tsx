import { useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet } from 'react-native';
import { centsToInput, formatInput, inputToCents, pressKey } from '../../domain/amount-input';
import { today } from '../../domain/date';
import { deleteGoalNote, savedOf, timeLeft, type Goal, type Period } from '../../domain/goal';
import { useGoals } from '../../state/goals';
import { Segmented } from '../../ui/controls';
import { AmountField, DeleteRow, Fields, TextField } from '../../ui/fields';
import { NumberPad } from '../../ui/number-pad';
import { Sheet, type SheetHandle } from '../../ui/sheet';
import { Txt } from '../../ui/text';

const PERIODS = [
  { value: 'day', title: 'Per day' },
  { value: 'week', title: 'Per week' },
  { value: 'month', title: 'Per month' },
] as const;

/** A new goal, or `goal` filled in for editing. */
export function GoalSheet({ goal, onClosed }: { goal?: Goal; onClosed: () => void }) {
  const { saveGoal, removeGoal } = useGoals();
  const sheet = useRef<SheetHandle>(null);
  const [name, setName] = useState(goal?.name ?? '');
  const [typed, setTyped] = useState({
    price: goal ? centsToInput(goal.price) : '',
    planned: goal ? centsToInput(goal.planned) : '',
  });
  const [active, setActive] = useState<keyof typeof typed>('price');
  const [period, setPeriod] = useState<Period>(goal?.period ?? 'week');

  const next = { name: name.trim(), price: inputToCents(typed.price), planned: inputToCents(typed.planned), period };
  const left = next.price - savedOf(goal?.savings ?? []);
  const changed = goal
    ? next.name !== goal.name || next.price !== goal.price || next.planned !== goal.planned || period !== goal.period
    : !!next.name || !!typed.price || !!typed.planned;

  const amountField = (field: keyof typeof typed, title: string) => (
    <AmountField
      name={title}
      text={formatInput(typed[field])}
      empty={!typed[field]}
      active={active === field}
      onPress={() => setActive(field)}
    />
  );

  return (
    <Sheet
      ref={sheet}
      tall
      title={goal ? 'Edit goal' : 'New goal'}
      action={goal ? 'Save' : 'Create'}
      actionDisabled={!next.name || !next.price || !next.planned || !changed}
      onAction={() => sheet.current?.store(() => saveGoal(next, goal?.id), 'This goal could not be saved.')}
      unsaved={changed && (goal ? 'Discard your changes?' : 'Discard this goal?')}
      onClosed={onClosed}
    >
      <Fields>
        <TextField name="Name" hint="New phone" value={name} onChange={setName} />
        {amountField('price', 'Price')}
        {amountField('planned', 'I will save')}
      </Fields>
      <Segmented label="How often" options={PERIODS} value={period} onChange={setPeriod} />
      <Pressable accessible={false} onPress={Keyboard.dismiss} style={styles.hint}>
        <Txt weight={500} accessibilityLiveRegion="polite" style={styles.centered}>
          {!next.price || !next.planned
            ? ''
            : left > 0
              ? timeLeft(left, next.planned, period, today())
              : 'Goal reached'}
        </Txt>
      </Pressable>
      {goal && (
        <DeleteRow
          title="Delete goal"
          onPress={() =>
            sheet.current?.ask({
              title: 'Are you sure?',
              note: deleteGoalNote(goal),
              yes: 'Delete',
              no: 'Cancel',
              onYes: () => sheet.current?.store(() => removeGoal(goal.id), 'This goal could not be deleted.'),
            })
          }
        />
      )}
      <NumberPad onKey={(key) => setTyped((now) => ({ ...now, [active]: pressKey(now[active], key) }))} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  hint: { flex: 1, minHeight: 22, justifyContent: 'center' },
  centered: { textAlign: 'center' },
});
