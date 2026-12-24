import { useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet } from 'react-native';
import { centsToInput, formatInput, inputToCents, pressKey } from '../../domain/amount-input';
import { billNote, dayOfBill } from '../../domain/bill';
import { monthName, monthOf, startDate, today } from '../../domain/date';
import { deleteNote, ENTRY_NOUN, entryLabel, typedLabel, type Entry, type EntryType } from '../../domain/entry';
import { moveProblem } from '../../domain/goal';
import { walletMonth } from '../../domain/wallet';
import { useWallet } from '../../state/wallet';
import { Amount } from '../../ui/amount';
import { Segmented } from '../../ui/controls';
import { DateField, DeleteRow, Fields, SwitchField, TextField } from '../../ui/fields';
import { NumberPad } from '../../ui/number-pad';
import { Sheet, type SheetHandle } from '../../ui/sheet';
import { Hint, Note } from '../../ui/text';

const TYPES = [
  { value: 'expense', title: 'Expense' },
  { value: 'savings', title: 'Savings' },
  { value: 'budget', title: 'Monthly budget', flex: 1.35 },
] as const;

const EMPTY = { input: '', text: '' };

/** A new entry, or `entry` filled in for editing. */
export function EntrySheet({ entry, onClosed }: { entry?: Entry; onClosed: () => void }) {
  const { entries, goals, month, saveEntry, removeEntry, removeAndStop } = useWallet();
  const sheet = useRef<SheetHandle>(null);
  const [type, setType] = useState<EntryType>(entry?.type ?? 'expense');
  // Each type keeps its own amount and label, so nothing typed for one shows up in another.
  const [typed, setTyped] = useState(() => {
    const all = { expense: EMPTY, savings: EMPTY, budget: EMPTY };
    return entry ? { ...all, [entry.type]: { input: centsToInput(entry.cents), text: typedLabel(entry) } } : all;
  });
  const [date, setDate] = useState(() => entry?.date ?? startDate(month, today()));
  const [monthly, setMonthly] = useState(!!entry?.billId);

  const { input, text } = typed[type];
  const cents = inputToCents(input);
  // A saving has no label to type, but money for a goal or from a CSV file has a name to keep.
  const label = entry?.type === 'savings' ? entry.label : entryLabel(type, text);
  const bill = type === 'expense' && monthly;
  const goal = entry?.goalId ? goals.find(({ id }) => id === entry.goalId) : undefined;
  const problem =
    entry && goal
      ? moveProblem(cents, { extra: walletMonth(entries, monthOf(today())).extra, goal, already: entry.cents })
      : '';
  const changed = entry
    ? cents !== entry.cents || label !== entry.label || date !== entry.date || monthly !== !!entry.billId
    : Object.values(typed).some((one) => one.input || one.text.trim());

  const monthOnly = monthName(monthOf(entry?.date ?? date)).split(' ')[0];

  const save = (later = false) =>
    sheet.current?.store(
      () => saveEntry({ type, cents, label, date }, { was: entry, monthly: bill, later }),
      'This entry could not be saved.',
    );
  const askWhichMonths = () =>
    sheet.current?.ask({
      title: 'Which months should change?',
      yes: `Only ${monthOnly}`,
      onYes: () => save(),
      alt: `${monthOnly} and later`,
      onAlt: () => save(true),
      no: 'Cancel',
      calm: true,
    });

  const askToDelete = (entry: Entry) => {
    const remove = (change: () => void) => () => sheet.current?.store(change, 'This entry could not be deleted.');
    const one = remove(() => removeEntry(entry.id));
    sheet.current?.ask({
      title: 'Are you sure?',
      no: 'Cancel',
      ...(entry.billId
        ? {
            note: `“${entry.label}” is filled in every month. You can’t undo this.`,
            yes: `Delete only ${monthOnly}`,
            onYes: one,
            alt: 'Delete and stop the bill',
            onAlt: remove(() => removeAndStop(entry)),
          }
        : { note: deleteNote(entry, goal?.name), yes: 'Delete', onYes: one }),
    });
  };

  return (
    <Sheet
      ref={sheet}
      tall
      title={entry ? `Edit ${ENTRY_NOUN[entry.type]}` : 'New entry'}
      action="Save"
      actionDisabled={!cents || !changed || !!problem}
      onAction={() => (entry?.billId && bill ? askWhichMonths() : save())}
      unsaved={changed && (entry ? 'Discard your changes?' : 'Discard this entry?')}
      onClosed={onClosed}
    >
      {!entry && <Segmented label="Type" options={TYPES} value={type} onChange={setType} />}
      <Pressable accessible={false} onPress={Keyboard.dismiss} style={styles.amount}>
        <Amount text={formatInput(input)} size={56} line={68} center color={input ? 'ink' : 'zero'} />
        {!!problem && <Hint problem>{problem}</Hint>}
      </Pressable>
      <Fields>
        {type !== 'savings' && (
          <TextField
            name={type === 'budget' ? 'From' : 'Label'}
            hint={type === 'budget' ? 'Income' : 'Electricity, food…'}
            value={text}
            onChange={(now) => setTyped((all) => ({ ...all, [type]: { ...all[type], text: now } }))}
          />
        )}
        <DateField value={date} latest={goal && today()} onChange={setDate} />
        {type === 'expense' && <SwitchField name="Every month" on={monthly} onChange={setMonthly} />}
      </Fields>
      {bill && <Note>{billNote(dayOfBill(date, entry))}</Note>}
      {entry && (
        <DeleteRow title={`Delete ${ENTRY_NOUN[entry.type]}`} onPress={() => askToDelete(entry)} />
      )}
      <NumberPad
        onKey={(key) => setTyped((all) => ({ ...all, [type]: { ...all[type], input: pressKey(all[type].input, key) } }))}
      />
    </Sheet>
  );
}

// On a short phone the number pad gives way, not the amount.
const styles = StyleSheet.create({ amount: { flex: 1, minHeight: 88, justifyContent: 'center' } });
