import { DateField } from '../wallet/due-date-field';
import { useRef, useState } from 'react';
import { Alert, ScrollView } from 'react-native';
import { db } from '../../data/open';
import { pay } from '../../data/undo';
import { changePayment } from '../../data/payments';
import { shortDate, today } from '../../domain/date';
import { AllocationSheet } from './allocation-sheet';
import { dueAmount, type Due } from '../../domain/dues';
import type { Entry, NewEntry } from '../../domain/entry';
import { category, expenseChoices, linkedDue } from '../../domain/payments';
import { walletAmount } from '../../domain/wallet';
import { useWallet } from '../../state/wallet';
import { Card, Pill } from '../../ui/controls';
import { Fields } from '../../ui/fields';
import { Sheet, type SheetHandle } from '../../ui/sheet';
import { Txt } from '../../ui/text';
import { Touch } from '../../ui/touch';
import { styles } from '../overview/report';
import { Balance, Hint, LinkAction, scheduled, WalletNotice } from './payment-ui';

type Step = 'review' | 'choose' | 'new';
export function ConfirmPayment({ item, close, choose, current, reopen, create }: { current?: Entry; reopen?: () => void; create?: boolean; item: Due; close: () => void; choose: boolean }) {
  const wallet = useWallet();
  const { entries, plans, hidden, refresh } = wallet;
  const { available, matches } = expenseChoices(plans, entries, item, today());
  const [step, show] = useState<Step>(create ? 'new' : choose ? 'choose' : matches.length ? 'review' : 'new');
  const [selected, select] = useState(matches[0]?.id);
  const [date, setDate] = useState(today);
  const ref = useRef<SheetHandle>(null);
  const saving = useRef(false);
  const existing = step === 'review' ? available.find(e => e.id === selected) : undefined;
  const { plan } = item;
  const [split,setSplit] = useState(false);
  if (split || (!current && step === 'new' && dueAmount(item) !== plan.cents)) {
    return <AllocationSheet plan={plan} focus={item.date} existing={existing} close={close} />;
  }
  const expense: NewEntry = existing ?? { type: 'expense', label: plan.name, icon: category(plan), date, cents: plan.cents };
  const money = (cents: number) => walletAmount(cents, hidden);
  const describe = (e: Entry) => [e.label,money(e.cents),shortDate(e.date)].join(' · ');
  function save() {
    if (saving.current) return;
    saving.current = true;
    try {
      if (current && existing) { changePayment(db,wallet,item,existing); refresh(); }
      else wallet.completed(pay(db, wallet, { expense, existing, due: item, origin: existing ? 'wallet' : 'dues' }));
      ref.current?.close();
    } catch {
      saving.current = false;
      refresh();
      Alert.alert('Payment couldn’t be saved', 'Check Wallet again before retrying.', [
        { text: 'Cancel', onPress: () => ref.current?.close() },
        { text: 'Try again', onPress: () => show('choose') },
      ]);
    }
  }
  return <Sheet ref={ref} title={current ? 'Change payment' : step === 'choose' ? 'Wallet expenses' : existing ? 'Review match' : 'Confirm payment'}
    tall pullContent={false} action="" onAction={save} onClosed={close}>
    <ScrollView contentContainerStyle={styles.stack}>
      <Txt weight={600}>{scheduled(item)}</Txt>
      <Txt size={24} weight={700}>{money(dueAmount(item))}</Txt>
      {current && <Card><Txt>Current payment</Txt><Txt weight={600}>{describe(current)}</Txt></Card>}
      {step === 'choose' ? <>
        <Txt weight={600}>Other payments</Txt>
        {!available.length && <Txt>No matching expenses</Txt>}
        {available.map(e => <Touch key={e.id} role="button" onPress={() => { select(e.id); show('review'); }}>
          <Card><Txt>{describe(e)}</Txt></Card>
        </Touch>)}
        {current && reopen ? <LinkAction title="I haven’t recorded it yet" onPress={reopen} /> :
          <LinkAction title="Record a new payment" onPress={() => show('new')} />}
      </> : existing ? <>
        {existing.label !== plan.name && <Hint>The labels differ. Check both records before continuing.</Hint>}
        <Txt>{current ? 'Correct payment' : 'Wallet'} · {describe(existing)}</Txt>
        <Balance expense={existing} existing />
        <WalletNotice paid={existing.date} due={item.date} />
        {!!existing.billId && <Hint>Using this payment stops this old automatic bill. Past expenses stay in Wallet.</Hint>}
        {!current && (existing.cents !== plan.cents || dueAmount(item) !== plan.cents) && !existing.billId && !linkedDue(plans,existing.id)
          ? <Pill title="Allocate existing expense" onPress={() => setSplit(true)} />
          : existing.cents !== plan.cents || dueAmount(item) !== plan.cents ? <Hint>{hidden ? 'Amounts differ. Check the payment.' : 'The expense is ' + money(Math.abs(existing.cents - plan.cents)) + (existing.cents < plan.cents ? ' below' : ' above') + ' the scheduled amount.'}</Hint> : <>
          <Hint>{current ? 'Both expenses stay in Wallet. Only the selected payment will mark this due paid.' :
            'Use this expense and stop reminders for this payment. No new deduction.'}</Hint>
          <Pill title="Use this payment" onPress={save} />
        </>}
        {!current && <LinkAction title="Record a new payment" onPress={() => show('new')} />}
        <LinkAction title="Choose another" onPress={() => show('choose')} />
      </> : step === 'new' ? <>
        <Fields><DateField name="Paid on" value={date} latest={today()} onChange={setDate} /></Fields>
        <Balance expense={expense} due={item} />
        <WalletNotice paid={date} due={item.date} />
        <Hint>{matches.length ? 'Possible Wallet match. Confirm only for a different payment.' : 'This records one Wallet expense. No money will be sent.'}</Hint>
        <Pill title="Mark as paid" onPress={save} />
        <LinkAction title="Already recorded in Wallet?" onPress={() => show('choose')} />
      </> : <LinkAction title="Check Wallet expenses again" onPress={() => show('choose')} />}
    </ScrollView>
  </Sheet>;
}
