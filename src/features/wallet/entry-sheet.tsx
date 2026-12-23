import { useRef, useState } from 'react';
import { Keyboard, Pressable, StyleSheet } from 'react-native';
import { centsToInput, formatInput, inputToCents, pressKey } from '../../domain/amount-input';
import { startDate, today } from '../../domain/date';
import { deleteNote, ENTRY_NOUN, entryLabel, typedLabel, type Entry, type EntryType } from '../../domain/entry';
import { useWallet } from '../../state/wallet';
import { Amount } from '../../ui/amount';
import { Segmented } from '../../ui/controls';
import { DateField, DeleteRow, Fields, TextField } from '../../ui/fields';
import { NumberPad } from '../../ui/number-pad';
import { Sheet, type SheetHandle } from '../../ui/sheet';

const TYPES = [
  { value: 'expense', title: 'Expense' },
  { value: 'savings', title: 'Savings' },
  { value: 'budget', title: 'Monthly budget', flex: 1.35 },
] as const;

const EMPTY = { input: '', text: '' };

/** A new entry, or `entry` filled in for editing. */
export function EntrySheet({ entry, onClosed }: { entry?: Entry; onClosed: () => void }) {
  const { month, saveEntry, removeEntry } = useWallet();
  const sheet = useRef<SheetHandle>(null);
  const [type, setType] = useState<EntryType>(entry?.type ?? 'expense');
  // Each type keeps its own amount and label, so nothing typed for one shows up in another.
  const [typed, setTyped] = useState(() => {
    const all = { expense: EMPTY, savings: EMPTY, budget: EMPTY };
    return entry ? { ...all, [entry.type]: { input: centsToInput(entry.cents), text: typedLabel(entry) } } : all;
  });
  const [date, setDate] = useState(() => entry?.date ?? startDate(month, today()));

  const { input, text } = typed[type];
  const cents = inputToCents(input);
  const label = entryLabel(type, text);
  const changed = entry
    ? cents !== entry.cents || label !== entry.label || date !== entry.date
    : Object.values(typed).some((one) => one.input || one.text.trim());

  return (
    <Sheet
      ref={sheet}
      tall
      title={entry ? `Edit ${ENTRY_NOUN[entry.type]}` : 'New entry'}
      action="Save"
      actionDisabled={!cents || !changed}
      onAction={() =>
        sheet.current?.store(
          () => saveEntry({ type, cents, label, date }, entry?.id),
          'This entry could not be saved.',
        )
      }
      unsaved={changed && (entry ? 'Discard your changes?' : 'Discard this entry?')}
      onClosed={onClosed}
    >
      {!entry && <Segmented label="Type" options={TYPES} value={type} onChange={setType} />}
      <Pressable accessible={false} onPress={Keyboard.dismiss} style={styles.amount}>
        <Amount text={formatInput(input)} size={56} line={68} center color={input ? 'ink' : 'zero'} />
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
        <DateField value={date} onChange={setDate} />
      </Fields>
      {entry && (
        <DeleteRow
          title={`Delete ${ENTRY_NOUN[entry.type]}`}
          onPress={() =>
            sheet.current?.ask({
              title: 'Are you sure?',
              note: deleteNote(entry),
              yes: 'Delete',
              no: 'Cancel',
              onYes: () => sheet.current?.store(() => removeEntry(entry.id), 'This entry could not be deleted.'),
            })
          }
        />
      )}
      <NumberPad
        onKey={(key) => setTyped((all) => ({ ...all, [type]: { ...all[type], input: pressKey(all[type].input, key) } }))}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({ amount: { flex: 1, justifyContent: 'center' } });
