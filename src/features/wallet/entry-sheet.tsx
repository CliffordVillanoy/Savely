import { openSettings } from 'expo-linking';
import { useRef, useState } from 'react';
import { Alert, Keyboard, Pressable, StyleSheet } from 'react-native';
import { askForCamera } from '../../data/receipt-reader';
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
import { Icon } from '../../ui/icon';
import { NumberPad } from '../../ui/number-pad';
import { Sheet, type SheetHandle } from '../../ui/sheet';
import { Hint, Note, Txt } from '../../ui/text';
import { useColors } from '../../ui/theme';
import { Touch } from '../../ui/touch';
import { ScanReceipt } from '../scan/scan-receipt';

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
  const [scanning, setScanning] = useState(false);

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

  const change = (now: Partial<typeof EMPTY>) =>
    setTyped((all) => ({ ...all, [type]: { ...all[type], ...now } }));

  const asking = useRef(false);
  const scan = async () => {
    if (asking.current) return; // a second tap must not ask twice
    asking.current = true;
    Keyboard.dismiss();
    if (await askForCamera().catch(() => false)) setScanning(true);
    else
      sheet.current?.ask({
        title: 'Savely can’t use the camera',
        note: 'Allow the camera in the settings of your phone, or type the amount.',
        yes: 'Open phone settings',
        onYes: () => {
          openSettings().catch(() => Alert.alert('The settings could not be opened.', 'Please try again.'));
        },
        no: 'Type the amount',
        calm: true,
      });
    asking.current = false;
  };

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
    <>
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
        {!entry && type === 'expense' && !monthly && <ScanButton hidden={!!input} onPress={scan} />}
        <Fields>
          {type !== 'savings' && (
            <TextField
              name={type === 'budget' ? 'From' : 'Label'}
              hint={type === 'budget' ? 'Income' : 'Electricity, food…'}
              value={text}
              onChange={(now) => change({ text: now })}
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
      {scanning && (
        <ScanReceipt
          onUse={(cents) => {
            change({ input: centsToInput(cents) });
            setScanning(false);
          }}
          onClosed={() => setScanning(false)}
        />
      )}
    </>
  );
}

function ScanButton({ hidden, onPress }: { hidden: boolean; onPress: () => void }) {
  return (
    <Touch
      role="button"
      disabled={hidden}
      onPress={onPress}
      importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
      style={[styles.scan, { backgroundColor: useColors().card }, hidden && styles.hidden]}
    >
      <Icon name="photo-camera" size={22} />
      <Txt weight={500}>Scan receipt</Txt>
    </Touch>
  );
}

// On a short phone the number pad gives way, not the amount.
const styles = StyleSheet.create({
  amount: { flex: 1, minHeight: 88, justifyContent: 'center' },
  scan: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    borderRadius: 22,
    paddingHorizontal: 18,
    marginBottom: 4,
  },
  hidden: { opacity: 0 }, // keeps its place, so that nothing moves after the first digit
});
