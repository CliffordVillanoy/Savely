import { DateField } from '../wallet/due-date-field';
import { useRef, useState } from 'react';
import { Keyboard, ScrollView, View } from 'react-native';
import { centsToInput, formatInput, inputToCents, pressKey } from '../../domain/amount-input';
import { LAST_YEAR, shortDate } from '../../domain/date';
import { type Kind, type Plan } from '../../domain/dues';
import { formatPeso } from '../../domain/money';
import { Amount } from '../../ui/amount';
import { IconButton, Segmented } from '../../ui/controls';
import { Fields, SwitchField, TextField } from '../../ui/fields';
import { Icon } from '../../ui/icon';
import { NumberPad } from '../../ui/number-pad';
import { Sheet, type SheetHandle } from '../../ui/sheet';
import { Note, Txt } from '../../ui/text';
import { styles } from '../overview/report';
import { Options, ReminderRow, useTiming } from './reminders';

export function TypeIcon({ kind }: { kind: Kind }) {
  return <Icon name={kind === 'Bill' ? 'bills' : 'installment'} size={28} />;
}

type Props = { close: () => void; save: (plan: Plan) => void };

export function Timing({ plan, save, close }: Props & { plan: Plan }) {
  const ref = useRef<SheetHandle>(null);
  const { defaults, enabled } = useTiming();
  const [days, setDays] = useState(plan.alerts);
  return <Sheet ref={ref} title="Remind me" action="Save" onClosed={close}
    onAction={() => ref.current?.store(() => save({ ...plan, alerts: days }), 'Could not save reminders.')}>
    <Fields><SwitchField name="Use default" on={!days} onChange={on => setDays(on ? undefined : defaults)} /></Fields>
    {days && <Options value={days} change={setDays} />}
    <Note>{enabled ? 'Clear all timings to turn reminders off for this payment plan.' : 'Turn on Dues reminders using the bell to receive notifications.'}</Note>
  </Sheet>;
}

export function Form({ plan, save, close }: Props & { plan: Plan }) {
  const ref = useRef<SheetHandle>(null);
  const [draft, set] = useState(plan);
  const [input, type] = useState(plan.cents ? centsToInput(plan.cents) : '');
  const [timing, show] = useState(false);
  const { defaults, enabled } = useTiming();
  const installment = plan.kind === 'Installment';
  const cents = inputToCents(input);
  const frozen = Object.keys(plan.paid).length > 0;
  const [year, month] = draft.first.split('-').map(Number);
  const tooLate = installment && year * 12 + month + draft.count - 1 > LAST_YEAR * 12 + 12;
  return <Sheet ref={ref} title={plan.id ? 'Edit bill' : installment ? 'New installment' : 'New bill'}
    action={plan.id ? 'Save' : 'Add'} onClosed={close} tall pullContent={false}
    actionDisabled={!draft.name.trim() || !cents || tooLate}
    onAction={() => ref.current?.store(() => save({ ...draft, name: draft.name.trim(), cents }), 'Could not save this due.')}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.stack}>
      <View style={{ alignItems: 'center' }}>
        <TypeIcon kind={plan.kind} />
        <Txt color="label" size={15}>{installment ? 'Monthly payment' : 'Bill amount'}</Txt>
      </View>
      <Amount text={formatInput(input)} size={38} line={46} center />
      <Fields>
        <TextField name="Name" hint={installment ? 'Phone' : 'Internet'} value={draft.name} onChange={name => set({ ...draft, name })} />
        {frozen ? <Txt>First due date · {shortDate(plan.first)}</Txt> :
          <DateField name={installment ? 'First due date' : 'Due date'} value={draft.first} onChange={first => set({ ...draft, first })} />}
        {installment ? (
          <View style={styles.line}>
            <Txt style={styles.fill}>Payments</Txt>
            <IconButton icon="chevron-left" label="Fewer payments" disabled={draft.count <= 1} onPress={() => set({ ...draft, count: draft.count - 1 })} />
            <Txt>{draft.count}</Txt>
            <IconButton icon="chevron-right" label="More payments" disabled={draft.count >= 60} onPress={() => set({ ...draft, count: draft.count + 1 })} />
          </View>
        ) : !frozen && <SwitchField name="Every month" on={!draft.count} onChange={on => set({ ...draft, count: on ? 0 : 1 })} />}
        <ReminderRow value={draft.alerts} onPress={() => { Keyboard.dismiss(); show(!timing); }} />
      </Fields>
      {timing && <>
        <Segmented label="Reminder timing" value={draft.alerts ? 'custom' : 'default'}
          options={[{value:'default',title:'Default'},{value:'custom',title:'Custom'}] as const}
          onChange={v => set({ ...draft, alerts: v === 'custom' ? defaults : undefined })} />
        {draft.alerts && <Options value={draft.alerts} change={alerts => set({ ...draft, alerts })} />}
        {!enabled && <Note>Turn on Dues reminders using the bell to receive notifications.</Note>}
      </>}
      {installment && <Txt weight={600} style={styles.centered}>Total · {formatPeso(cents * draft.count)}</Txt>}
      {tooLate && <Note>Choose an earlier date so the plan ends by December 2100.</Note>}
    </ScrollView>
    {!frozen && <NumberPad compact onKey={key => type(pressKey(input, key))} />}
  </Sheet>;
}
