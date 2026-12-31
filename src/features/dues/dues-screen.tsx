import { useIsFocused } from 'expo-router';
import { use, useEffect, useState } from 'react';
import { Alert, AppState, BackHandler, ScrollView, View } from 'react-native';
import { storePlan } from '../../data/dues';
import { db } from '../../data/open';
import { dayHeading, monthOf, monthName, shortDate, today } from '../../domain/date';
import { AllocationSheet } from './allocation-sheet';
import { dueAmount, duesIn, payment, paymentTiming, type Due, type Kind, type Plan } from '../../domain/dues';
import { period } from '../../domain/payday';
import { walletMonth } from '../../domain/wallet';
import { formatPeso } from '../../domain/money';
import { useWallet } from '../../state/wallet';
import { Card, IconButton, Pill, Segmented } from '../../ui/controls';
import { Icon } from '../../ui/icon';
import { Screen, TitleBar } from '../../ui/screen';
import { useTabBarSpace } from '../../ui/tab-bar';
import { Txt } from '../../ui/text';
import { Touch } from '../../ui/touch';
import { DetailSheet, styles } from '../overview/report';
import { DueNotification } from '../outside/use-outside-taps';
import { Calendar, status } from './calendar';
import { nextUnpaid, recurring, totalCount } from '../../domain/schedule';
import { ManageSchedule } from './schedule-fields';
import { reversePayment, updateSchedule } from '../../data/payments';
import { addSchedule } from '../../data/undo';
import { expenseChoices } from '../../domain/payments';
import { EntrySheet } from '../wallet/entry-sheet';
import { ConfirmPayment } from './confirm-payment';
import { Hint, LinkAction, TimingNote } from './payment-ui';
import { Form, Timing, TypeIcon } from './forms';
import { ReminderRow, Reminders } from './reminders';

const filters = [{value:'All',title:'All'}, {value:'Bill',title:'Bills'}, {value:'Installment',title:'Installments'}] as const;
type Page = 'home' | 'all' | 'reminders';
type Modal = 'create' | 'choose' | 'pay' | 'link' | 'expense' | 'timing' | Plan;

export function DuesScreen() {
  const target = use(DueNotification);
  return <CalendarScreen key={target?.tap} date={target?.date} initial={target?.id ?? 0} />;
}

function CalendarScreen({ date = '', initial }: { date?: string; initial: number }) {
  const wallet = useWallet();
  const { plans, entries, refresh, hidden } = wallet;
  const [month, setMonth] = useState(monthOf(date || today()));
  const [selected, pick] = useState(date);
  const [filter, setFilter] = useState<Kind | 'All'>('All');
  const [page, go] = useState<Page>('home');
  const [id, view] = useState(initial || 0);
  const [modal, open] = useState<Modal>();
  const focused = useIsFocused();
  const [day, setDay] = useState(today);
  useEffect(() => {
    if (!focused) return;
    const check = () => setDay(today());
    check();
    const timer = setInterval(check, 60_000);
    const listener = AppState.addEventListener('change', state => { if (state === 'active') check(); });
    return () => { clearInterval(timer); listener.remove(); };
  }, [focused]);
  const current = monthOf(day);
  const all = duesIn(plans, month);
  const items = all.filter(d => filter === 'All' || d.plan.kind === filter);
  const detail = all.find(d => d.plan.id === id);
  const editable = detail && nextUnpaid(detail.plan,day);
  const [editing, editSchedule] = useState<Plan>();
  const expense = entries.find(e => e.id === detail?.plan.links?.[month]?.entryId);
  const visible = items.filter(item => selected ? item.date === selected : !item.paid);
  const paddingBottom = useTabBarSpace();
  const change = (next: string) => { setMonth(next); pick(''); };
  const back = () => { if (detail) view(0); else go('home'); };
  useEffect(() => {
    if (!focused || (!id && page === 'home')) return;
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      if (id) view(0); else go('home');
      return true;
    });
    return () => listener.remove();
  }, [focused, id, page]);

  function save(plan: Plan) {
    if (plan.id) {
      storePlan(db,plan);
      refresh();
    } else wallet.completed(addSchedule(db,plan));
    if (!plan.id || (detail && plan.first !== detail.plan.first)) {
      change(monthOf(plan.first));
      setFilter('All');
      if (plan.id) view(plan.id);
      else pick(plan.first);
    }
  }
  const close = () => {
    open(undefined);
    if (id && !detail) view(0);
  };
  const choose = () => open('choose');
  const rows = (list: Due[]) => list.map(item => {
    const timing = !item.paid && paymentTiming(item.date, day, false);
    return (
      <Touch key={item.plan.id} role="button" onPress={() => view(item.plan.id)}>
        <Card style={styles.line}>
          <TypeIcon kind={item.plan.kind} />
          <View style={styles.fill}>
            <Txt weight={600}>{item.plan.name}</Txt>
            <Txt size={14} color="label">{shortDate(item.date)}{item.plan.kind === 'Installment' && !item.plan.standalone ? ' · Monthly payment' : ''}</Txt>
          </View>
          <View style={{ maxWidth: '42%', alignItems: 'flex-end' }}>
            <Txt numberOfLines={1} adjustsFontSizeToFit weight={600}>{hidden ? '₱••••' : formatPeso(dueAmount(item))}</Txt>
            {!item.paid && dueAmount(item) < item.plan.cents && <Txt size={13} color="label">Partially paid</Txt>}
            <Txt size={14} color={item.paid ? 'goal' : timing ? timing.late ? 'red' : 'amber' : 'label'}>
              {timing ? timing.title : status(item)}
            </Txt>
          </View>
          <Icon name="chevron-right" size={14} color="label" />
        </Card>
      </Touch>
    );
  });
  const first = !plans.length && month === current;
  return <Screen>
    {page === 'reminders' ? <Reminders back={back} /> : <>
      {detail ? <TitleBar title={detail.plan.kind} back="Back" onBack={back}
        right={editable ? <IconButton icon="edit" label="Edit schedule" onPress={() => editSchedule(detail.plan)} /> :
          !detail.plan.parts && !detail.plan.standalone && !recurring(detail.plan) && detail.plan.kind === 'Bill' && <IconButton icon="edit" label="Edit bill" onPress={() => open(detail.plan)} />} /> :
        page === 'all' ? <TitleBar title={monthName(month)} size={22} back="Back" onBack={back} /> :
        <View style={[styles.line, { height: 56 }]}>
          <Txt size={28} line={34} weight={700} style={styles.fill}>Dues</Txt>
          <IconButton icon="notifications" label="Reminder settings" onPress={() => go('reminders')} />
          {!first && <IconButton icon="add" label="Add a due" size={40} onPress={choose} />}
        </View>}
      <ScrollView key={id || page} contentContainerStyle={[styles.stack, { paddingBottom }]}>
        {detail ? <Details item={detail} open={open} save={save} /> :
          page === 'all' ? ['Overdue','Upcoming','Paid'].map(group => {
            const list = items.filter(item => status(item) === group || (group === 'Upcoming' && status(item) === 'Due today'));
            return list.length ? <View key={group} style={styles.stack}><Txt weight={600}>{group}</Txt>{rows(list)}</View> : null;
          }) : <>
            <Segmented label="Payment type" options={filters} value={filter} onChange={setFilter} />
            <Calendar month={month} change={change} items={items} selected={selected} pick={pick} />
            {!first && (!!items.length || !!selected) && <View style={styles.line}>
              <Txt weight={600} style={styles.fill}>{selected ? dayHeading(selected) : 'Up next'}</Txt>
              <Touch role="button" onPress={() => selected ? pick('') : go('all')} style={styles.link}>
                <Txt size={15} weight={600}>{selected ? 'Show upcoming' : 'See all'}</Txt>
              </Touch>
            </View>}
            {visible.length ? rows(visible) : <Card style={{ alignItems: 'center', gap: 10 }}>
              <Txt weight={600}>{first ? 'No dues yet' : selected ? 'Nothing due' : items.length ? 'All paid' : 'No scheduled payments'}</Txt>
              <Txt size={15} color="label" style={styles.centered}>{first ? 'Add a bill or installment to get a reminder before it’s due.' :
                selected ? 'No payments scheduled for this date.' : items.length ? 'You’re caught up for ' + monthName(month) + '.' :
                all.length ? 'No scheduled items in this view.' : 'There are no bills or installments due this month.'}</Txt>
              {first && <Pill title="+ Add a due" label="Add a due" onPress={choose} />}
              {month !== current && <Pill title="Return to current month" onPress={() => change(current)} />}
            </Card>}
          </>}
      </ScrollView>
    </>}
    {modal === 'choose' && <DetailSheet title="Add a due" onClosed={close}>
      {(['Bill','Installment'] as const).map(kind => (
        <Touch key={kind} role="button" onPress={() => open({ id: 0, kind, name: '', cents: 0,
          first: selected || (month === current ? today() : month + '-01'), count: kind === 'Bill' ? 1 : 12, paid: {} })}>
          <Card style={styles.line}><TypeIcon kind={kind} /><Txt style={styles.fill}>{kind}</Txt><Icon name="chevron-right" /></Card>
        </Touch>
      ))}
    </DetailSheet>}
    {typeof modal === 'object' && <Form plan={modal} close={close} save={save} />}
    {editing && <ManageSchedule plan={editing} close={() => editSchedule(undefined)}
      save={(plan,schedule) => {
        updateSchedule(db,wallet,plan,schedule);
        refresh();
        if (detail && !detail.paid && detail.date > today()) {
          if (schedule) { change(monthOf(schedule.next)); pick(schedule.next); }
          else view(0);
        }
      }} />}
    {(modal === 'pay' || modal === 'link' || modal === 'create') && detail && <ConfirmPayment create={modal === 'create'} item={detail} choose={modal === 'link'} close={close} />}
    {modal === 'expense' && expense && <EntrySheet entry={expense} onClosed={close} />}
    {modal === 'timing' && detail && <Timing plan={detail.plan} close={close} save={save} />}
  </Screen>;
}

const detailRow = { minHeight:54, justifyContent:'center' } as const;

function Details({ item, open, save }: { item: Due; open: (modal: Modal) => void; save: (p: Plan) => void }) {
  const wallet = useWallet();
  const { hidden, entries, plans, refresh } = wallet;
  const money = (cents: number) => hidden ? '₱••••' : formatPeso(cents);
  const { plan, paid, date } = item;
  const { payday, day } = wallet;
  const window = payday && payday !== 'skip' && !payday.hidden && !hidden ? period(payday,day) : undefined;
  const history = Object.entries(plan.paid)
    .filter(([key]) => !plan.parts?.some(p => p.month === key))
    .map(([month,date]) => ({month,date,cents:plan.links?.[month]?.cents ?? plan.cents}))
    .concat(plan.parts ?? []).sort((a,b) => b.date.localeCompare(a.date));
  const installment = !plan.standalone && plan.kind === 'Installment';
  const complete = installment && Object.keys(plan.paid).length === totalCount(plan);
  const monthly = recurring(plan);
  const next = paid && nextUnpaid(plan,date);
  const [menu, show] = useState<'view'|'edit'|'change'>();
  const close = () => show(undefined);
  const timing = !paid && paymentTiming(date,today(),false);
  const key = monthOf(date);
  const link = plan.links?.[key];
  const parts = plan.parts?.filter(p => p.month === key) ?? [];
  const [allocation,allocate] = useState<number>();
  const editPart = entries.find(e => e.id === allocation);
  const match = !paid && expenseChoices(plans,entries,item,today()).matches[0];
  const current = entries.find(e => e.id === link?.entryId);
  const keep = link?.origin === 'wallet';
  const action = keep ? 'Reopen and keep expense' : 'Undo payment';
  const undo = (missing = false) => {
    const remaining = keep ? entries : entries.filter(e => e.id !== link?.entryId);
    const { extra, overspent } = walletMonth(remaining,monthOf(paid ?? date));
    const consequence = keep ? 'Reopen this due and keep the expense. Balance stays at ' :
      'Reopen this due and remove its Wallet expense. Balance after undo is ';
    Alert.alert(action + '?', (link ? consequence + money(extra + overspent) + '. Eligible reminders will resume.' : 'Reopen this due. Wallet stays unchanged.') +
      (missing ? ' Recording a new payment will add an expense and reduce your balance.' : ''), [
    { text: 'Cancel' }, { text: action, onPress: () => {
      try {
        close();
        if (link) { reversePayment(db, wallet, item); refresh(); }
        else save(payment(plan, key));
        if (missing) open('create');
      } catch { refresh(); Alert.alert('Could not change payment', 'Review the payment and try again.'); }
    } },
    ]);
  };
  return <>
    <Card style={styles.stack}>
      <View style={{ alignItems: 'center', gap: 6, paddingBottom: paid ? 12 : 0 }}>
        <TypeIcon kind={plan.kind} />
        <Txt allowFontScaling weight={600} style={styles.centered}>{plan.name}</Txt>
        <Txt allowFontScaling size={30} line={38} weight={700} numberOfLines={1} adjustsFontSizeToFit>{money(dueAmount(item))}</Txt>
        {!paid && !!parts.length && <Txt color="goal">Partially paid · {money(plan.cents-dueAmount(item))} of {money(plan.cents)}</Txt>}
        {!timing && <Txt color={paid ? 'goal' : 'label'}>{complete ? 'Completed' : status(item)}</Txt>}
      </View>
      {paid && <View style={detailRow}><Txt allowFontScaling>Paid on · {shortDate(paid)}</Txt></View>}
      {paid && link && <Txt>Wallet · {monthName(monthOf(paid))}</Txt>}
      <View style={detailRow}><Txt allowFontScaling>Due date · {shortDate(date)}</Txt></View>
      <Txt>{plan.standalone ? 'One-time payment' : installment ? 'Monthly payment' : plan.count ? 'One-time bill' : 'Every month'}</Txt>
      {!paid && !parts.length && <LinkAction title={monthly ? 'Pay part or multiple months' : 'Pay part of this bill'} onPress={() => allocate(0)} />}
      {timing && <TimingNote timing={timing} />}
      {!paid && !!window?.days && window.end && date <= window.end && <Txt size={14} color="label">Included in your spending estimate.</Txt>}
      {!paid && !complete && !plan.standalone && <ReminderRow value={plan.alerts} onPress={() => open('timing')} />}
      {parts.map(p => <Touch key={p.entryId} role="button" style={detailRow} onPress={() => allocate(p.entryId)}>
        <Txt weight={600}>{shortDate(p.date)} · {money(p.cents)} ›</Txt>
        <Txt size={14} color="label">Wallet · {monthName(monthOf(p.date))} · Edit payment</Txt>
      </Touch>)}
      {paid ? <>
        {current && <Touch role="button" style={detailRow} onPress={() => show('view')}>
          <Txt weight={600} allowFontScaling>View payment</Txt>
        </Touch>}
        {!parts.length && !plan.standalone && (current ? <LinkAction title="Edit payment" onPress={() => show('edit')} /> :
          <LinkAction title={action} onPress={() => undo()} />)}
      </> : parts.length ? <>
        <Pill title="Pay remaining amount" onPress={() => allocate(0)} />
        <LinkAction title="Use a Wallet payment" onPress={() => open('link')} />
      </> : match ? <>
        <Hint>{'Possible Wallet match\n' + match.label + ' · ' + money(match.cents) + ' · ' + shortDate(match.date)}</Hint>
        <Pill title="Review match" onPress={() => open('pay')} />
        <LinkAction title="Record a new payment" onPress={() => open('create')} />
      </> : <>
        <Hint>{'Not yet in Wallet\nMark this as paid to record one Wallet expense.'}</Hint>
        <Pill title="Mark as paid" onPress={() => open('pay')} />
        <LinkAction title="Use a Wallet payment" onPress={() => open('link')} />
      </>}
    </Card>
    {allocation !== undefined && <AllocationSheet plan={plan} focus={date} edit={editPart} close={() => allocate(undefined)} />}
    {next && <Card style={detailRow}><Txt allowFontScaling>Next due · {shortDate(next.date)}</Txt></Card>}
    {paid && monthly && <View style={[styles.line,{ padding:12, borderRadius:14, backgroundColor:'#2ea66c20' }]}>
      <Icon name="check" color="goal" /><Txt color="goal" weight={600} allowFontScaling style={styles.fill}>Paid for this month</Txt>
    </View>}
    {plan.through && <Txt color="label">Future schedule · Off</Txt>}
    {current && menu === 'view' && <DetailSheet title="Payment" onClosed={close}>
      <Txt weight={600}>{current.label}</Txt><Txt>{money(current.cents)}</Txt>
      <Txt>Paid on · {shortDate(current.date)}</Txt>
      <Txt>Due date · {shortDate(date)}</Txt>
      <Pill title="Edit payment" onPress={() => show('edit')} />
    </DetailSheet>}
    {current && menu === 'edit' && <DetailSheet title="Edit payment" onClosed={close}>
      <LinkAction title="Correct payment details" onPress={() => { close(); open('expense'); }} />
      {!plan.standalone && <>
        <LinkAction title="Change payment" onPress={() => show('change')} />
        <LinkAction title={action} onPress={() => undo()} />
      </>}
    </DetailSheet>}
    {current && menu === 'change' && <ConfirmPayment item={item} current={current} choose close={close} reopen={() => undo(true)} />}
    {!!history.length && <>
      <Txt weight={600}>Payment history</Txt>
      <Card style={styles.stack}>
        {history.map(({month,date,cents},i) => <View key={month+i} style={styles.line}>
          <View style={styles.fill}><Txt>{shortDate(date)}</Txt>
            <Txt size={13} color="label">For {monthName(month)}</Txt></View>
          <Txt weight={600}>{money(cents)}</Txt>
        </View>)}
      </Card>
    </>}
  </>;
}
