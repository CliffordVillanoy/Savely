import { DateField } from '../wallet/due-date-field';
import { useRef, useState } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { centsToInput, formatInput, inputToCents, pressKey } from '../../domain/amount-input';
import { today } from '../../domain/date';
import {
  deleteGoalNote,
  duePassed,
  firstDue,
  neededPer,
  savedOf,
  timeLeft,
  type GoalIcon,
  type Goal,
  type Period,
} from '../../domain/goal';
import { formatPeso } from '../../domain/money';
import { useGoals } from '../../state/goals';
import { Segmented } from '../../ui/controls';
import { AmountField, DeleteRow, Fields, SwitchField, TextField } from '../../ui/fields';
import { NumberPad } from '../../ui/number-pad';
import { Sheet, type SheetHandle } from '../../ui/sheet';
import { Txt } from '../../ui/text';
import { GoalTile, IconPicker } from './goal-icon';

const PERIODS = [
  { value: 'day', title: 'Per day' },
  { value: 'week', title: 'Per week' },
  { value: 'month', title: 'Per month' },
] as const;

/** A new goal, or `goal` filled in for editing. */
export function GoalSheet({ goal, reschedule, onClosed }: { goal?: Goal; reschedule?: boolean; onClosed: () => void }) {
  const { saveGoal, removeGoal } = useGoals();
  const sheet = useRef<SheetHandle>(null);
  const [icon, setIcon] = useState<GoalIcon>(goal?.icon ?? 'goal');
  const [name, setName] = useState(goal?.name ?? '');
  const [typed, setTyped] = useState({
    price: goal ? centsToInput(goal.price) : '',
    planned: goal ? centsToInput(goal.planned) : '',
  });
  const [active, setActive] = useState<keyof typeof typed>('price');
  const [period, setPeriod] = useState<Period>(goal?.period ?? 'week');
  const [now] = useState(today);
  const [dated, setDated] = useState(!!goal?.due);
  const [due, setDue] = useState(() => reschedule ? firstDue(now) : goal?.due ?? firstDue(now));

  const price = inputToCents(typed.price);
  const left = price - savedOf(goal?.savings ?? []);
  const late = dated && duePassed(due, now);
  const needed = dated && left > 0 ? neededPer(left, due, period, now) : 0;
  const next = {
    icon,
    name: name.trim(),
    price,
    // With a target date nobody has to type this, but a goal always has it, for when the date is removed.
    planned: inputToCents(typed.planned) || (dated ? needed || price : 0),
    period,
    due: dated ? due : null,
  };
  const ready = !!price && !!next.planned && !late;
  const changed = icon !== (goal?.icon ?? 'goal') || (goal
    ? next.name !== goal.name || next.price !== goal.price || next.planned !== goal.planned || period !== goal.period ||
      next.due !== (goal.due ?? null)
    : !!next.name || !!typed.price || !!typed.planned || dated);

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
      tall={!reschedule}
      pullContent={!!reschedule}
      title={reschedule ? 'Reschedule' : goal ? 'Edit goal' : 'New goal'}
      action={goal ? 'Save' : 'Create'}
      actionDisabled={!next.name || !ready || !changed}
      onAction={() => sheet.current?.store(() => saveGoal(next, goal?.id), 'This goal could not be saved.')}
      unsaved={changed && (goal ? 'Discard your changes?' : 'Discard this goal?')}
      onClosed={onClosed}
    >
      {reschedule && goal ? (
        <View style={styles.stack}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <GoalTile icon={icon} />
            <View style={{ flex: 1 }}>
              <Txt weight={600}>{goal.name}</Txt>
              <Txt size={15} color="label">{formatPeso(left)} left</Txt>
            </View>
          </View>
          <Fields><DateField name="Target date" value={due} onChange={setDue} /></Fields>
        </View>
      ) : (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.stack}>
          <IconPicker value={icon} onChange={setIcon} />
          <Fields>
            <TextField name="Name" hint="New phone" value={name} onChange={setName} />
            {amountField('price', 'Target amount')}
            <SwitchField
              name="Reach it by a date"
              on={dated}
              onChange={(on) => {
                Keyboard.dismiss();
                setDated(on);
                setActive('price');
              }}
            />
            {dated ? (
              <DateField name="Target date" value={due} onChange={setDue} />
            ) : (
              amountField('planned', 'I will save')
            )}
          </Fields>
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
        </ScrollView>
      )}
      <Segmented label="How often" options={PERIODS} value={period} onChange={setPeriod} />
      <Pressable accessible={false} onPress={Keyboard.dismiss} style={styles.hint}>
        <Txt weight={500} color={late ? 'red' : 'ink'} accessibilityLiveRegion="polite" style={styles.centered}>
          {late
            ? 'Pick a date after today'
            : !ready
              ? ''
              : left <= 0
                ? 'Goal reached'
                : dated
                  ? `Save ${formatPeso(needed)} per ${period}`
                  : timeLeft(left, next.planned, period, now)}
        </Txt>
      </Pressable>
      {!reschedule && <NumberPad compact onKey={(key) => setTyped((now) => ({ ...now, [active]: pressKey(now[active], key) }))} />}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 12 },
  hint: { minHeight: 22, justifyContent: 'center' },
  centered: { textAlign: 'center' },
});
