import { useState } from 'react';
import { ScrollView } from 'react-native';
import { monthOf, shortDate } from '../../domain/date';
import { Preview } from './preview';
import { dueAmount, payment, type Due, type Plan } from '../../domain/dues';
import type { Entry, NewEntry } from '../../domain/entry';
import { walletAmount } from '../../domain/wallet';
import { useWallet } from '../../state/wallet';
import { Pill } from '../../ui/controls';
import { Txt } from '../../ui/text';
import { Balance, Hint, LinkAction, scheduled, WalletNotice } from '../dues/payment-ui';
import { styles } from '../overview/report';

type Props = {
  dueDate: string;
  split:(item:Due,existing?:Entry)=>void;
  reuse?: Plan;
  recurring: boolean;
  expense: NewEntry;
  matches: Due[];
  prior?: Entry;
  save: (due?: Due, existing?: Entry, separate?: boolean, reuseId?: number) => void;
  edit: (entry: Entry) => void;
  cancel: () => void;
};

export function PaymentReview({ split, dueDate, reuse, recurring, expense, matches, prior, save, edit, cancel }: Props) {
  const { entries, hidden, plans } = useWallet();
  const [index, select] = useState(0);
  const [separate, confirm] = useState(false);
  const item = matches[index];
  const link = item?.plan.links?.[monthOf(item.date)];
  const part = item?.paid ? item.plan.parts?.find(p => p.month === monthOf(item.date) && p.date === item.paid) : undefined;
  const previous = link || part ? entries.find(e => e.id === (link || part)?.entryId) : prior;
  const paid = item?.paid || previous?.date;
  const money = (amount: number) => walletAmount(amount, hidden);
  const different = item && (item.plan.cents !== expense.cents || dueAmount(item) !== item.plan.cents);
  if (reuse && !matches.some(m => m.paid === expense.date)) return <>
    <Txt weight={600}>Use the existing schedule?</Txt>
    <Txt>{reuse.name} · {money(reuse.cents)}</Txt>
    <Txt>Next due date · {shortDate(reuse.first)}</Txt>
    <WalletNotice paid={prior?.date ?? expense.date} due={dueDate} />
    <Hint>{prior ? 'Use your existing Wallet payment and keep the monthly reminders. No new deduction.' :
      'Save this payment once and keep the existing monthly reminders.'}</Hint>
    <Pill title="Use existing schedule" onPress={() => save(undefined,prior,false,reuse.id)} />
    <LinkAction title="Review entry" onPress={cancel} />
  </>;
  if (!item && !prior) return <>
    <Txt weight={600}>{expense.label} · {money(expense.cents)}</Txt>
    <Txt>Paid on · {shortDate(expense.date)}</Txt>
    {!!dueDate && <Txt>Due date · {shortDate(dueDate)}</Txt>}
    <WalletNotice paid={expense.date} due={dueDate} />
    <Balance expense={expense} />
    <Pill title="Record payment" onPress={() => save()} />
    <LinkAction title="Cancel" onPress={cancel} />
  </>;
  return <ScrollView contentContainerStyle={styles.stack}>
    <Txt weight={700} size={22}>{separate ? 'Save as a different payment?' :
      paid ? 'Already paid on ' + shortDate(paid) : 'Is this the same payment?'}</Txt>
    <Txt>{expense.label} · {money(expense.cents)} · {shortDate(expense.date)}</Txt>
    {item && <Txt weight={600}>{scheduled(item)} · {money(dueAmount(item))}</Txt>}
    {(!paid || separate) && <WalletNotice paid={expense.date} due={separate ? dueDate : item?.date ?? dueDate} />}
    {separate ? <>
      <Hint>{item && !item.paid ? 'The scheduled payment stays unpaid and reminders continue.' : 'The original payment stays unchanged.'}</Hint>
      <Balance expense={expense} />
      <Pill title="Save as separate expense" onPress={() => save(undefined,undefined,true)} />
    </> : <>
      {paid ? <>
        <Hint>No new deduction. Check the original payment before adding another expense.</Hint>
        {previous && <Pill title="View expense" onPress={() => edit(previous)} />}
        {prior && recurring && !item && <>
          <Txt>{prior.label} · {shortDate(prior.date)} · {money(prior.cents)}</Txt>
          <Hint>{prior.billId ? 'Replace the old automatic bill with this schedule. Past expenses stay in Wallet.' :
            'Use this Wallet expense to start the schedule. No new deduction.'}</Hint>
          <LinkAction title="Use this payment" onPress={() => save(undefined,prior)} />
        </>}
        {prior && item && !item.paid && different && !prior.billId && <LinkAction title="Allocate this expense" onPress={() => split(item,prior)} />}
        {prior && !item?.paid && item && !different && <>
          <Hint>{prior.billId ? 'Using this expense stops its old automatic bill. Past expenses stay in Wallet.' : 'Use the existing expense without another deduction.'}</Hint>
          <LinkAction title="Use this payment" onPress={() => save(item,prior)} />
        </>}
      </> : different ? <>
        <Hint>Review how this amount applies to outstanding payments.</Hint>
        <Pill title="Allocate payment" onPress={() => split(item)} />
      </> : <>
        <Preview row={expense} plans={plans.map(p => p.id === item.plan.id ? payment(p,monthOf(item.date),expense.date) : p)} />
        <Hint>{recurring && !item.plan.standalone && (item.plan.count !== 1 || item.plan.kind === 'Installment') ?
          'Use the existing schedule and keep future reminders. Only this payment will be marked paid.' :
          'One expense in Wallet. Saving marks this payment paid and stops its reminders.'}</Hint>
        <Pill title="Save and mark paid" onPress={() => save(item)} />
      </>}
      {matches.length > 1 && <LinkAction title="Check another match" onPress={() => select((index+1)%matches.length)} />}
      <LinkAction title="Save separately" onPress={() => confirm(true)} />
    </>}
    <LinkAction title="Cancel" onPress={cancel} />
  </ScrollView>;
}
