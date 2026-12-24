import { useRef, useState } from 'react';
import { View } from 'react-native';
import { centsToInput, formatInput, inputToCents, pressKey } from '../../domain/amount-input';
import { monthOf, today } from '../../domain/date';
import { movedNote } from '../../domain/entry';
import { deleteSavingNote, moveProblem, type Goal, type Saving } from '../../domain/goal';
import { walletMonth } from '../../domain/wallet';
import { useGoals } from '../../state/goals';
import { useWallet } from '../../state/wallet';
import { Amount } from '../../ui/amount';
import { DateField, DeleteRow, Fields } from '../../ui/fields';
import { NumberPad } from '../../ui/number-pad';
import { Sheet, type SheetHandle } from '../../ui/sheet';
import { Hint } from '../../ui/text';

type Props = { goal: Goal; saving?: Saving; onClosed: () => void };

/** New savings for a goal, or `saving` filled in for editing. */
export function SavingSheet({ goal, saving, onClosed }: Props) {
  const { saveSaving, removeSaving } = useGoals();
  const { entries } = useWallet();
  const sheet = useRef<SheetHandle>(null);
  const [input, setInput] = useState(saving ? centsToInput(saving.cents) : '');
  const [date, setDate] = useState(() => saving?.date ?? today());

  const cents = inputToCents(input);
  // Money that came from Extra cannot grow past what is left of Extra, or past the goal.
  const problem = saving?.entryId
    ? moveProblem(cents, { extra: walletMonth(entries, monthOf(today())).extra, goal, already: saving.cents })
    : '';
  const changed = saving ? cents !== saving.cents || date !== saving.date : !!input;

  return (
    <Sheet
      ref={sheet}
      title={saving ? 'Edit saving' : goal.name}
      action="Save"
      actionDisabled={!cents || !changed || !!problem}
      onAction={() =>
        sheet.current?.store(() => saveSaving(goal.id, { cents, date }, saving?.id), 'This saving could not be saved.')
      }
      unsaved={changed && (saving ? 'Discard your changes?' : 'Discard this amount?')}
      onClosed={onClosed}
    >
      <View style={{ paddingVertical: 14 }}>
        <Amount text={formatInput(input)} size={56} line={68} center color={input ? 'ink' : 'zero'} />
        {!!problem && <Hint problem>{problem}</Hint>}
      </View>
      <Fields>
        <DateField value={date} latest={today()} onChange={setDate} />
      </Fields>
      {saving && (
        <DeleteRow
          title="Delete saving"
          onPress={() =>
            sheet.current?.ask({
              title: 'Are you sure?',
              note: saving.entryId ? movedNote(saving.cents, goal.name) : deleteSavingNote(saving),
              yes: 'Delete',
              no: 'Cancel',
              onYes: () => sheet.current?.store(() => removeSaving(saving.id), 'This saving could not be deleted.'),
            })
          }
        />
      )}
      <NumberPad onKey={(key) => setInput((now) => pressKey(now, key))} />
    </Sheet>
  );
}
