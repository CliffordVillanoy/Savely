import { useRef, useState } from 'react';
import { Alert, Keyboard, ScrollView, View } from 'react-native';
import { db } from '../../data/open';
import { allocate } from '../../data/undo';
import { distribute, openDates, partDates, releasePayment, withParts } from '../../domain/allocation';
import { centsToInput, inputToCents } from '../../domain/amount-input';
import { monthOf, shortDate, today } from '../../domain/date';
import { remaining, type Plan } from '../../domain/dues';
import type { Entry, NewEntry } from '../../domain/entry';
import { category, linkedDue } from '../../domain/payments';
import { useWallet } from '../../state/wallet';
import { Card, Pill } from '../../ui/controls';
import { Fields } from '../../ui/fields';
import { Sheet, type SheetHandle } from '../../ui/sheet';
import { Txt } from '../../ui/text';
import { Touch } from '../../ui/touch';
import { styles } from '../overview/report';
import { DateField } from '../wallet/due-date-field';
import { MoneyField, Preview } from '../wallet/preview';
import { useMoney } from '../wallet/use-money';
import { Hint, LinkAction, WalletNotice } from './payment-ui';

type Props = {
  plan:Plan; focus:string; draft?:NewEntry; edit?:Entry; existing?:Entry;
  close:()=>void; saved?:(date:string)=>void;
};

export function AllocationSheet({plan,focus,draft,edit,existing,close,saved}:Props) {
  const wallet = useWallet();
  const {money,hidden} = useMoney();
  const ref = useRef<SheetHandle>(null);
  const saving = useRef(false);
  const old = plan.parts?.find(p => p.entryId === edit?.id);
  const keep = old?.origin === 'wallet' || plan.links?.[monthOf(focus)]?.origin === 'wallet';
  const linked = existing;
  const base = edit ? releasePayment(plan,edit.id) : plan;
  const dates = openDates(base,focus > wallet.day ? focus : wallet.day);
  const outstanding = (date:string) => remaining(base,monthOf(date));
  const [date,setDate] = useState(linked?.date ?? draft?.date ?? edit?.date ?? wallet.day);
  const [input,setInput] = useState(() => centsToInput(linked?.cents ?? draft?.cents ?? edit?.cents ?? outstanding(focus)));
  const [chosen,choose] = useState<string[]|undefined>(() => edit && old ? partDates(plan,edit.id) :
    edit && draft && draft.cents <= outstanding(focus) ? [focus] :
    !draft && !existing ? [focus] : undefined);
  const [expanded,expand] = useState(false);
  const cents = inputToCents(input);
  const {slices,left} = distribute(base,chosen ?? dates,cents);
  const selected = dates.filter(d => slices.some(s => s.month === monthOf(d)));
  const valid = cents > 0 && left === 0 && date <= today();
  const preview = withParts(base,[...(base.parts ?? []),...slices.map(s => ({...s,date,entryId:-1,origin:'dues' as const}))]);
  const row:NewEntry = {type:'expense',icon:category(plan),label:existing?.label ?? draft?.label ?? edit?.label ?? plan.name,cents,date};
  const duplicate = !edit && !existing && wallet.entries.find(e => e.type === 'expense' && e.cents === cents && e.date === date &&
    (e.label.trim().toLowerCase() === row.label.trim().toLowerCase() || plan.parts?.some(p => p.entryId === e.id)));
  const reusable = duplicate && !duplicate.billId && !linkedDue(wallet.plans,duplicate.id) ? duplicate : undefined;
  function save(remove=false,reuse=existing) {
    if (saving.current || (!remove && !valid)) return;
    saving.current = true;
    try {
      const undo = allocate(db,wallet,plan.id,{date,cents,label:row.label,slices:remove ? [] : slices,editId:edit?.id,existingId:reuse?.id});
      wallet.completed(undo);
      ref.current?.close();
      saved?.(date);
    } catch {
      saving.current = false;
      wallet.refresh();
      Alert.alert('Payment changed','Review the remaining amounts and try again.');
    }
  }
  function toggle(d:string) {
    const active = chosen ?? selected;
    const next = dates.filter(day => day === d ? !active.includes(day) : active.includes(day));
    choose(next);
    if (!linked) {
      const amount = next.reduce((sum,day) => sum+outstanding(day),0);
      if (amount <= 999999999) setInput(centsToInput(amount));
    }
  }
  return <Sheet ref={ref} title={edit ? 'Edit payment' : 'Allocate payment'} action="" onAction={() => save()}
    onClosed={close} tall pullContent={false}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.stack}>
      <Txt weight={600} allowFontScaling>{plan.name}</Txt>
      {linked ? <Hint>{'Using ' + money(cents) + ' from ' + shortDate(date) + '. Your balance stays the same.'}</Hint> : <Fields>
        <MoneyField label="Payment (₱)" input={input} change={v => {
          setInput(v);
          if (!expanded && !edit) choose(undefined);
        }} />
        <DateField name="Paid on" value={date} latest={today()} onChange={setDate} />
      </Fields>}
      <Txt size={14} color="label">{chosen ? 'Selected payments' : 'Oldest unpaid first'} · {selected.length} {selected.length === 1 ? 'payment' : 'payments'}</Txt>
      <Card>
        {(expanded ? dates : selected).map(d => {
          const amount = slices.find(s => s.month === monthOf(d))?.cents ?? 0;
          const rest = outstanding(d)-amount;
          const checked = (chosen ?? selected).includes(d);
          return <Touch key={d} role="checkbox" aria-checked={checked} onPress={() => { Keyboard.dismiss();toggle(d);expand(true); }}
            style={{minHeight:56,paddingVertical:6}}>
            <View style={styles.line}>
              <Txt weight={600} style={styles.fill}>{checked ? '✓  ' : '○  '}{shortDate(d)}</Txt>
              <Txt weight={600} color={amount ? 'goal':'label'}>{money(amount || outstanding(d))}</Txt>
            </View>
            <Txt size={14} color="label">{d < wallet.day ? 'Overdue' : d === wallet.day ? 'Due today' : 'Upcoming'}
              {amount && !hidden ? ' · ' + (rest ? money(rest) + ' left' : 'Covered') : ''}</Txt>
          </Touch>;
        })}
        <LinkAction title={expanded ? 'Show selected only' : 'Choose months'} onPress={() => expand(!expanded)} />
        {chosen && <LinkAction title="Apply oldest first" onPress={() => choose(undefined)} />}
      </Card>
      {!!left && <Txt color="red">{money(left)} unallocated. Select more months or reduce the amount.</Txt>}
      {valid && <>
        <WalletNotice paid={date} due={selected.find(d => monthOf(d) !== monthOf(date)) ?? ''} />
        <Preview row={row} was={edit ?? existing} plans={wallet.plans.map(p => p.id === plan.id ? preview : p)} />
      </>}
      {duplicate && <Hint>There’s a payment with the same amount and date. Check it before adding another expense.</Hint>}
      {reusable && valid && <Pill title="Use existing expense" onPress={() => save(false,reusable)} />}
      {duplicate ? <LinkAction title="Record a separate payment" onPress={() => {
        if (valid) Alert.alert('Deduct again?', 'Only continue for a different payment.',[
          {text:'Cancel'},{text:'Record separately',onPress:()=>save()},
        ]);
      }} /> : <Pill disabled={!valid} title={edit ? 'Save changes' : 'Confirm payment'} onPress={() => save()} />}
      {edit && <LinkAction title={keep ? 'Unlink payment' : 'Undo payment'} onPress={() => Alert.alert(
        'Reopen all covered amounts?',keep ? 'Your Wallet expense will stay.' : 'This removes one Wallet expense of ' + money(edit.cents) + '.',
        [{text:'Cancel'},{text:'Reopen',onPress:()=>save(true)}])} />}
    </ScrollView>
  </Sheet>;
}
