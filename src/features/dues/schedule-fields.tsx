import { useRef, useState } from 'react';
import { Keyboard, ScrollView, TextInput, View } from 'react-native';
import { shortDate, today, toIsoDate } from '../../domain/date';
import type { Kind, Plan } from '../../domain/dues';
import { lastPayment, nextUnpaid, totalCount, type Schedule } from '../../domain/schedule';
import { Card } from '../../ui/controls';
import { Fields, SwitchField, TextField } from '../../ui/fields';
import { Icon } from '../../ui/icon';
import { Sheet, type SheetHandle } from '../../ui/sheet';
import { FONT, Note, Txt } from '../../ui/text';
import { useColors } from '../../ui/theme';
import { Touch } from '../../ui/touch';
import { styles } from '../overview/report';
import { DateField } from '../wallet/due-date-field';
import { Options, ReminderRow, useTiming } from './reminders';

const months = (n: number) => n + (n === 1 ? ' month' : ' months');

function MonthPicker({ value, change, close }: { value: Schedule; change: (s: Schedule) => void; close: () => void }) {
  const ref = useRef<SheetHandle>(null);
  const [text, type] = useState(String(value.remaining));
  const remaining = Number(text);
  const last = lastPayment({ ...value, remaining });
  const colors = useColors();
  const step = (delta: number) => <Touch role="button" accessibilityLabel={delta < 0 ? 'One fewer month' : 'One more month'}
    disabled={delta < 0 ? remaining <= 1 : remaining >= 60} style={{ width: 48, height: 48, justifyContent: 'center', alignItems: 'center' }}
    onPress={() => type(String(remaining+delta))}><Txt size={28} line={34}>{delta < 0 ? '−' : '+'}</Txt></Touch>;
  return <Sheet ref={ref} title="Remaining months" action="Done" actionDisabled={!last} onClosed={close} pullContent={false}
    onAction={() => { if (last) { change({ ...value,remaining }); ref.current?.close(); } }}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.stack}>
      <Note>{'Include the payment due on ' + shortDate(value.next) + ' in the count.'}</Note>
      <Card style={styles.line}>
        {step(-1)}
        <View style={{ flex: 1, alignItems: 'center' }}>
          <TextInput accessibilityLabel="Remaining months" keyboardType="number-pad" selectTextOnFocus maxLength={2}
            style={{ fontFamily:FONT[600], fontSize:32, color:colors.ink, width:'100%', textAlign:'center', minHeight:48 }}
            value={text} onChangeText={s => { if (/^\d*$/.test(s)) type(s); }} />
          <Txt color="label">{remaining === 1 ? 'month' : 'months'}</Txt>
        </View>
        {step(1)}
      </Card>
      <View style={{ flexDirection:'row', flexWrap:'wrap', gap:8, justifyContent:'center' }}>
        {[3,6,9,12,18,24].map(n => <Touch key={n} role="button" aria-selected={remaining === n} onPress={() => type(String(n))}
          style={{ width:'31%', minHeight:46, borderRadius:14, alignItems:'center', justifyContent:'center',
            backgroundColor: remaining === n ? colors.ink : colors.card }}>
          <Txt size={14} color={remaining === n ? 'onInk' : 'ink'}>{months(n)}</Txt>
        </Touch>)}
      </View>
      <Txt accessibilityLiveRegion="polite" weight={600} color={last ? 'ink' : 'red'}>
        {last ? 'Last payment due · ' + shortDate(last) : 'Choose 1–60 months ending by December 2100.'}
      </Txt>
    </ScrollView>
  </Sheet>;
}

type Props = { kind: Kind; value: Schedule; change: (s: Schedule) => void; earliest: string; first?: boolean };
export function ScheduleFields({ kind, value, change, earliest, first }: Props) {
  const [picker, showPicker] = useState(false);
  const [timing, showTiming] = useState(false);
  const { enabled, defaults } = useTiming();
  const last = lastPayment(value);
  return <>
    <Fields>
      <DateField name={first ? 'Due date' : 'Next due date'} value={value.next} earliest={earliest} onChange={next => change({
        ...value,next,preferredDay: next === value.next ? value.preferredDay : undefined,
      })} />
      {first && kind === 'Bill' && <SwitchField name="Every month" on={value.remaining === 0}
        onChange={on => change({...value,remaining:on ? 0 : 1})} />}
      {kind === 'Installment' && <Touch role="button" style={[styles.line,{minHeight:54}]}
        onPress={() => { Keyboard.dismiss(); showPicker(true); }}>
        <Txt style={styles.fill}>Remaining months</Txt><Txt weight={500}>{months(value.remaining)}</Txt>
        <Icon name="chevron-right" color="label" size={14} />
      </Touch>}
      <ReminderRow value={value.alerts} onPress={() => { Keyboard.dismiss(); showTiming(!timing); }} />
    </Fields>
    {timing && <>
      <Fields><SwitchField name="Use default" on={!value.alerts} onChange={on => change({...value,alerts:on ? undefined : defaults})} /></Fields>
      {value.alerts && <Options value={value.alerts} change={alerts => change({...value,alerts})} />}
      {!enabled && <Note>Turn on Dues reminders using the bell to receive notifications.</Note>}
    </>}
    {kind === 'Installment' && <Note>{last ? 'Last payment due · ' + shortDate(last) : 'Choose an earlier date or fewer months.'}</Note>}
    {picker && <MonthPicker value={value} change={change} close={() => showPicker(false)} />}
  </>;
}

export function ManageSchedule({ plan, save, close }: { plan: Plan; save: (plan: Plan, schedule?: Schedule) => void; close: () => void }) {
  const ref = useRef<SheetHandle>(null);
  const upcoming = nextUnpaid(plan,today())!;
  const [name, rename] = useState(plan.name);
  const [value, change] = useState<Schedule>(() => ({
    next: upcoming.date, remaining: plan.count ? totalCount(plan)-upcoming.number+1 : 1,
    alerts:plan.alerts, preferredDay:plan.preferredDay ?? Number(plan.first.slice(8)),
  }));
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate()+1);
  const stop = () => ref.current?.ask({ title:'Stop future monthly payments?',
    note:'Future unpaid payments and reminders will be removed. Earlier payments and overdue items will stay.',
    yes:'Stop future payments', no:'Keep schedule',
    onYes:() => ref.current?.store(() => save(plan),'Could not stop the schedule.') });
  return <Sheet ref={ref} title="Edit schedule" action="Save" onClosed={close} pullContent={false} tall
    actionDisabled={!name.trim() || (plan.kind === 'Installment' && !lastPayment(value))}
    onAction={() => ref.current?.store(() => save({...plan,name:name.trim()},value),'Check the next due date and any payments already recorded.')}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.stack}>
      <Fields>
        <TextField name="Name" hint={plan.name} value={name} onChange={rename} />
        <SwitchField name={plan.kind === 'Bill' ? 'Every month' : 'Monthly installment'} on onChange={stop} />
      </Fields>
      <ScheduleFields kind={plan.kind} value={value} change={change} earliest={toIsoDate(tomorrow)} />
      <Note>Past payments stay in your history.</Note>
    </ScrollView>
  </Sheet>;
}
