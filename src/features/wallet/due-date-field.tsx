import { useRef, useState } from 'react';
import { Keyboard, ScrollView, useWindowDimensions } from 'react-native';
import { billDate } from '../../domain/bill';
import { monthOf, shortDate, today } from '../../domain/date';
import { duesIn, type Kind } from '../../domain/dues';
import { useWallet } from '../../state/wallet';
import { DateRow } from '../../ui/fields';
import { Sheet, type SheetHandle } from '../../ui/sheet';
import { Note, Txt } from '../../ui/text';
import { Calendar } from '../dues/calendar';
import { Touch } from '../../ui/touch';
import { styles } from '../overview/report';

type Props = { name?: string; display?: string; earliest?: string; latest?: string; kind?: Kind; value: string; paid?: string; onChange: (date: string) => void };

export function DateField(props: Props) {
  const [open, show] = useState(false);
  return <>
    <DateRow display={props.display} name={props.name ?? (props.paid ? 'Due date' : 'Date')} value={props.value} choose={() => { Keyboard.dismiss(); show(true); }} />
    {open && <Picker {...props} close={() => show(false)} />}
  </>;
}

// Remount with a fresh draft on each open. Cancel, Back and swipe never commit it.
function Picker({ earliest, latest, kind, value, paid, name = paid ? 'Due date' : 'Date', onChange, close }: Props & { close: () => void }) {
  const [focused, focus] = useState(false);
  const { plans } = useWallet();
  const sheet = useRef<SheetHandle>(null);
  // A short month limits the visible day without replacing the user's preferred day.
  const initial = value || paid || earliest || today();
  const [month, changeMonth] = useState(monthOf(initial));
  const [day, selectDay] = useState(Number(initial.slice(8)));
  const candidate = billDate(month, day);
  const draft = earliest && candidate < earliest ? earliest : latest && candidate > latest ? latest : candidate;
  const items = kind ? duesIn(plans.filter(p => p.kind === kind && !p.standalone),month) : [];
  const selected = items.filter(d => d.date === draft);
  const commit = (date: string) => { onChange(date); sheet.current?.close(); };
  return <Sheet ref={sheet} title={name} action="Done" onAction={() => commit(draft)} onClosed={close} pullContent={false}>
    <ScrollView style={{ maxHeight: useWindowDimensions().height * 0.72 }} contentContainerStyle={styles.stack}>
      <Calendar picker earliest={earliest} latest={latest} month={month} items={items} selected={draft} change={changeMonth}
        pick={date => selectDay(Number(date.slice(8)))} />
      {selected.map(({plan, paid: paidOn}) => <Note key={plan.id}>
        {plan.name + (paidOn ? ' · Paid on ' + shortDate(paidOn) : ' · Due ' + shortDate(draft))}
      </Note>)}
      {paid && <>
        <Note>{'Your payment date stays ' + shortDate(paid) + '.'}</Note>
        <Touch role="button" onFocus={() => focus(true)} onBlur={() => focus(false)} onPress={() => commit('')}
          style={{ width: '100%', minHeight: 46, alignItems: 'center', justifyContent: 'center' }}>
          <Txt weight={500} style={{ textDecorationLine: focused ? 'underline' : 'none' }}>No due date</Txt>
        </Touch>
      </>}
    </ScrollView>
  </Sheet>;
}
