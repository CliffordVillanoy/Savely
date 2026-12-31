import { AllocationSheet } from '../dues/allocation-sheet';
import { Preview, SavingChoices } from './preview';
import { allocatedPlan, partDates } from '../../domain/allocation';
import { recognize, suggestions } from '../../domain/expense-suggestions';
import { short } from './payday-sheet';
import { useMoney } from './use-money';
import { DateField } from '../wallet/due-date-field';
import { ScheduleFields } from '../dues/schedule-fields';
import { defaultSchedule, firstSchedule, lastPayment, type Schedule } from '../../domain/schedule';
import { router } from 'expo-router';
import { db } from '../../data/open';
import { pay, scheduleDue } from '../../data/undo';
import { paymentTiming, type Due } from '../../domain/dues';
import { linkedDue, matchingSchedule, walletMatches } from '../../domain/payments';
import { Hint, LinkAction, TimingNote } from '../dues/payment-ui';
import { SelectDue } from '../outside/use-outside-taps';
import { PaymentReview } from './payment-review';
import { openSettings } from 'expo-linking';
import { use, useMemo, useRef, useState } from 'react';
import { Alert, Keyboard, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { askForCamera } from '../../data/receipt-reader';
import { centsToInput, formatInput, inputToCents, pressKey } from '../../domain/amount-input';
import { addMonths, toIsoDate, shortDate, monthName, monthOf, startDate, today } from '../../domain/date';
import { deleteNote, EXPENSE_ICONS, type ExpenseIcon, ENTRY_NOUN, entryLabel, typedLabel, type Entry, type EntryType } from '../../domain/entry';
import { useWallet } from '../../state/wallet';
import { Amount } from '../../ui/amount';
import { Card, Segmented } from '../../ui/controls';
import { DeleteRow, Fields, SwitchField, TextField } from '../../ui/fields';
import { Icon } from '../../ui/icon';
import { NumberPad } from '../../ui/number-pad';
import { Sheet, type SheetHandle } from '../../ui/sheet';
import { Note, Txt } from '../../ui/text';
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
  const wallet = useWallet();
  const { goals, month, saveEntry, removeEntry, removeAndStop, entries, plans, refresh, setMonth } = wallet;
  const selectDue = use(SelectDue);
  const linked = entry && linkedDue(plans,entry.id);
  const { fixed, hidden } = useMoney();
  const [manual, setManual] = useState(false);
  const recent = useMemo(() => !entry && !hidden && !manual && monthOf(wallet.day) === month ?
    suggestions(entries,plans,wallet.day) : [],[entries,plans,entry,hidden,manual,month,wallet.day]);
  const [dueDate, setDueDate] = useState('');
  const [review, showReview] = useState(false);
  const [repeat, setRepeat] = useState<Schedule>();
  const [pending, setPending] = useState<Schedule>(() => firstSchedule(month,wallet.day));
  const [scheduled, setScheduled] = useState(month > monthOf(wallet.day));
  const [split,setSplit] = useState<{due:Due;existing?:Entry}>();
  const [view, edit] = useState<Entry>();
  const saving = useRef(false);
  const sheet = useRef<SheetHandle>(null);
  const [type, setType] = useState<EntryType>(entry?.type ?? 'expense');
  // Each type keeps its own amount and label, so nothing typed for one shows up in another.
  const [typed, setTyped] = useState(() => {
    const all = { expense: EMPTY, savings: EMPTY, budget: EMPTY };
    return entry ? { ...all, [entry.type]: { input: centsToInput(entry.cents), text: entry.icon === entry.label ? '' : typedLabel(entry) } } : all;
  });
  const [date, setDate] = useState(() => entry?.date ?? (month > monthOf(today()) ? today() : startDate(month, today())));
  const [selected, select] = useState<ExpenseIcon | null>(entry ? entry.icon ?? null : 'Bills');
  const suggest = type === 'expense' && recent.length > 0;
  const icon = type === 'expense' ? selected : null;
  const [monthly, setMonthly] = useState(!!entry?.billId);
  const [pad, setPad] = useState(scheduled);
  const [scanning, setScanning] = useState(false);

  const { input, text } = typed[type];
  const cents = inputToCents(input);
  // A saving has no label to type, but money for a goal or from a CSV file has a name to keep.
  const label = entry?.type === 'savings' ? entry.label : entryLabel(type, text.trim() || icon || '');
  const guess = !entry && !hidden && type === 'expense' && recognize(entries,plans,text);
  const duplicate = !entry && cents > 0 && entries.some(e => e.type === type && e.date === date &&
    e.cents === cents && e.label.toLowerCase() === label.toLowerCase());
  const payment = icon === 'Bills' || icon === 'Installments';
  const unpaid = !entry && payment && scheduled;
  const kind = icon === 'Bills' ? 'Bill' : 'Installment';
  const scheduledDate = linked?.date ?? (payment && !entry ? dueDate : '');
  const timing = scheduledDate && paymentTiming(scheduledDate, date, true);
  const expense = { icon, type, cents, label, date };
  const schedule = !entry && payment && !unpaid ? repeat : undefined;
  const collapsible = unpaid || !!schedule;
  const base = dueDate || date;
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate()+1);
  const nextMonth = addMonths(monthOf(base),1) + '-01';
  const earliest = nextMonth > today() ? nextMonth : toIsoDate(tomorrow);
  const invalid = unpaid
    ? pending.next < today() || (kind === 'Installment' && !lastPayment(pending))
    : schedule && (schedule.next < earliest || (kind === 'Installment' && !lastPayment(schedule)));
  const findMatches = () => walletMatches(plans,expense,dueDate)
    .filter(item => !schedule || item.paid || monthOf(item.date) < monthOf(schedule.next));
  const matches = review ? findMatches() : [];
  const reuse = schedule && matchingSchedule(plans,expense,schedule.next);
  const canPrepend = reuse && monthOf(base) < monthOf(reuse.first) && !reuse.previous?.some(d => monthOf(d) >= monthOf(base));
  function changeDate(paid: string, due: string) {
    setDate(paid);
    setDueDate(due);
    if (repeat?.preferredDay && (due || paid !== date)) {
      const { next, preferredDay } = defaultSchedule(due || paid,today());
      setRepeat({...repeat,next,preferredDay});
    }
  }
  const priorExpense = () => entries.find(e => e.type === 'expense' && e.cents === cents &&
    e.label.trim().toLowerCase() === label.toLowerCase() && (e.date === date ||
      (e.billId && monthOf(e.date) === monthOf(dueDate || date) && e.date <= today())) && !linkedDue(plans,e.id));
  const bill = type === 'expense' && monthly && (!payment || !!entry?.billId);
  const goal = entry?.goalId ? goals.find(({ id }) => id === entry.goalId) : undefined;
  const changed = entry
    ? icon !== (entry.icon ?? null) || cents !== entry.cents || label !== entry.label || date !== entry.date || monthly !== !!entry.billId
    : collapsible || (payment && !!dueDate) || selected !== 'Bills' || monthly || Object.values(typed).some((one) => one.input || one.text.trim());

  const monthOnly = monthName(monthOf(entry?.date ?? date)).split(' ')[0];

  const goTo = (id: number, day: string) => {
    sheet.current?.close();
    selectDue({ id, date: day, tap: Date.now() });
    router.navigate('/dues');
  };

  function record(due?: Due, existing?: Entry, separate = false, reuseId?: number) {
    if (saving.current) return;
    saving.current = true;
    try {
      wallet.completed(pay(db, wallet, { expense, existing, due, dueDate, origin: 'wallet',
        schedule: separate && reuse ? undefined : schedule, reuse:reuseId }));
      setMonth(monthOf(existing?.date ?? date));
      sheet.current?.close();
    } catch {
      saving.current = false;
      refresh();
      showReview(false);
      Alert.alert('Payment couldn’t be saved', 'Savely will check for an existing payment before saving again.', [
        { text: 'Cancel' }, { text: 'Try again', onPress: () => showReview(true) },
      ]);
    }
  }

  function submit() {
    if (entry && linked && !linked.plan.standalone && cents !== entry.cents) {
      setSplit({due:linked});
      return;
    }
    if (unpaid) {
      if (saving.current || invalid || !cents) return;
      saving.current = true;
      try {
        wallet.completed(scheduleDue(db,kind,label,cents,pending));
        goTo(0,pending.next);
      } catch {
        saving.current = false;
        refresh();
        Alert.alert('Couldn’t schedule payment', 'Check the date and look for an existing due or recurring Wallet expense.');
      }
      return;
    }
    if (!entry && payment) {
      Keyboard.dismiss();
      if (dueDate || findMatches().length || priorExpense() || reuse) showReview(true);
      else record();
    } else if (entry?.billId && bill) askWhichMonths();
    else if (duplicate) sheet.current?.ask({title:'Already recorded?',note:'There’s an identical entry on this date. Save another one?',
      yes:'Save separately',no:'Cancel',onYes:() => save(),calm:true});
    else save();
  }

  const save = (later = false) =>
    sheet.current?.store(
      () => saveEntry({ icon, type, cents, label, date }, { was: entry, monthly: bill, later }),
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
    const one = remove(() => {
      removeEntry(entry.id);
    });
    sheet.current?.ask({
      title: 'Are you sure?',
      no: 'Cancel',
      ...(entry.billId
        ? {
            note: `“${entry.label}” is filled in every month. Stopping the series can’t be undone.`,
            yes: `Delete only ${monthOnly}`,
            onYes: one,
            alt: 'Delete and stop the bill',
            onAlt: remove(() => removeAndStop(entry)),
          }
        : { note: entry.type === 'expense' ? 'Delete this expense?' : deleteNote(entry, goal?.name), yes: 'Delete', onYes: one }),
    });
  };

  const allocated = entry && allocatedPlan(plans,entry.id);
  if (allocated && entry) return <AllocationSheet plan={allocated} focus={partDates(allocated,entry.id)[0]} edit={entry} close={onClosed} saved={onClosed} />;
  return (
    <>
      <Sheet
        ref={sheet}
        tall
        pullContent={false}
        title={review ? 'Review payment' : entry ? `Edit ${ENTRY_NOUN[entry.type]}` : 'New entry'}
        action={review || suggest ? '' : unpaid ? 'Schedule' : payment && !entry ? (dueDate ? 'Review' : 'Record') : 'Save'}
        actionDisabled={!cents || !changed || !!invalid || (payment && !unpaid && date > today())}
        onAction={submit}
        onBack={review ? () => showReview(false) : undefined}
        unsaved={changed && (entry ? 'Discard your changes?' : 'Discard this entry?')}
        onClosed={onClosed}
      >
        {review ? <PaymentReview split={(due,existing) => setSplit({due,existing})} dueDate={dueDate} reuse={canPrepend ? reuse : undefined} recurring={!!schedule} expense={expense} matches={matches} prior={priorExpense()}
          save={record} edit={edit} cancel={() => showReview(false)} /> : <>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, gap: suggest ? 12 : 2 }}>
        {!entry && <Segmented label="Type" options={TYPES} value={type} onChange={setType} />}
        {suggest ? <>
          <Amount text="₱0" size={44} line={60} center color="zero" />
          <Txt weight={600}>Use a recent expense</Txt>
          <Card>{recent.map(({entry:row,due}) =>
            <Touch key={row.id} role="button" style={{paddingVertical:10,gap:3}} onPress={() => {
                change({input:centsToInput(row.cents),text:row.label === row.icon ? '' : typedLabel(row)});
                select(row.icon ?? null);
                setDueDate(due ?? '');
                setPending(firstSchedule(month,today(),due));
                setManual(true);
              }}>
              <View style={{flexDirection:'row',alignItems:'center',gap:6}}>
                <Txt numberOfLines={1} weight={600} style={{flex:1}}>{row.label}</Txt>
                <Txt size={15} weight={600} numberOfLines={1} adjustsFontSizeToFit style={{maxWidth:'52%'}}>{fixed(row.cents)}</Txt>
                <Icon name="chevron-right" size={16} />
              </View>
              <Txt allowFontScaling size={13} color="label">{row.icon ?? 'Expense'} · {due ? 'Due ' + short(due) : short(row.date)}</Txt>
            </Touch>)}</Card>
          <Note>Tap a suggestion to review the amount and date.</Note>
          <LinkAction title="Enter manually" onPress={() => setManual(true)} />
        </> : <>
        <Pressable accessible={collapsible} accessibilityRole="button" accessibilityLabel="Edit amount" onPress={() => { Keyboard.dismiss(); if (collapsible) setPad(true); }} style={styles.amount}>
          <Amount text={formatInput(input)} size={type === 'expense' ? 48 : 56} line={60} center color={input ? 'ink' : 'zero'} />
        </Pressable>
        {!entry && type === 'expense' && !monthly && !collapsible && !input && <ScanButton onPress={scan} />}
        {type === 'expense' && !linked && <IconPicker selected={selected} select={next => {
          select(next);
          setRepeat(undefined);
          if (next !== selected) setPending({...pending,remaining:1});
          if (!entry) setMonthly(false);
        }} />}
        {payment && !entry && <Segmented label="Payment status" options={[
          {value:'scheduled',title:'Schedule in Dues'}, {value:'paid',title:'Record a payment'},
        ]} value={unpaid ? 'scheduled' : 'paid'} onChange={status => {
          Keyboard.dismiss();
          if (unpaid && status === 'paid' && !dueDate) changeDate(date,pending.next);
          setScheduled(status === 'scheduled');
          setPad(!input);
        }} />}
        <Fields>
          {type !== 'savings' && (
            <TextField
              name={type === 'budget' ? 'From' : 'Label'}
              hint={type === 'budget' ? 'Income' : icon ?? 'Electricity, food…'}
              value={text}
              onChange={(now) => change({ text: now })}
            />
          )}
          {!unpaid && <DateField name={payment || linked ? 'Paid on' : 'Date'} value={date} latest={payment || linked || goal ? today() : undefined} onChange={paid => changeDate(paid,dueDate)} />}
          {payment && !entry && !unpaid && <DateField kind={kind} value={dueDate} paid={date} onChange={due => {
            changeDate(date,due);
            setPending({...firstSchedule(month,today(),due),remaining:pending.remaining,alerts:pending.alerts});
          }} />}
          {!payment && !linked && type === 'expense' && <SwitchField name="Schedule monthly in Dues" on={monthly} onChange={setMonthly} />}
        </Fields>
        {guess && (guess.type !== type || (guess.icon && guess.icon !== icon)) &&
          <LinkAction title={'Use ' + (guess.type === 'budget' ? 'Monthly budget' : guess.type === 'savings' ? 'Savings' : guess.icon)}
            onPress={() => {
              Keyboard.dismiss();
              if (guess.type === 'expense') {
                select(guess.icon ?? null); setRepeat(undefined); setMonthly(false); setPending(firstSchedule(month,today()));
              } else {
                setTyped(all => ({...all,expense:EMPTY,[guess.type]:{input,text:guess.type === 'budget' ? text : ''}}));
                setType(guess.type);
              }
            }} />}
        {!unpaid && !!cents && (!payment || !!entry) && <Preview row={expense} was={entry} />}
        {type === 'savings' && !entry && !hidden && monthOf(date) === monthOf(wallet.day) &&
          <SavingChoices choose={v => {Keyboard.dismiss();change({input:v});}} />}
        {unpaid ? <>
          <Hint>Wallet deducts this only when you mark it paid. After dues includes it when it falls within your spending period.</Hint>
          <ScheduleFields first kind={kind} value={pending} change={setPending} earliest={today()} />
        </> : timing ? <TimingNote timing={timing} /> : payment && !entry && <Hint>{dueDate > date ?
          'This deducts money on ' + shortDate(date) + '. Choose Schedule in Dues if you haven’t paid yet.' : dueDate ? 'Savely checks for a matching payment before saving.' :
          'Add the due date to help match this ' + (icon === 'Bills' ? 'bill.' : 'installment.')}</Hint>}
        {payment && !entry && !unpaid && <>
          <Fields><SwitchField name={icon === 'Bills' ? 'Every month' : 'Monthly installment'} on={!!schedule}
            onChange={on => { Keyboard.dismiss(); setPad(!input); setRepeat(on ? defaultSchedule(base,today()) : undefined); }} /></Fields>
          {schedule && <>
            <ScheduleFields kind={icon === 'Bills' ? 'Bill' : 'Installment'} value={schedule} change={setRepeat} earliest={earliest} />
            <Note>{invalid ? 'Choose a valid future schedule.' : 'Only this payment is deducted. Future payments stay unpaid.'}</Note>
          </>}
        </>}
        {payment && !entry && !unpaid && !!cents && !walletMatches(plans,expense,dueDate).length && !duplicate && <Preview row={expense} />}
        {linked && <Hint>{'Paid ' + shortDate(date) + ' · Due ' + shortDate(linked.date) + '\nWallet · ' + monthName(monthOf(date))}</Hint>}
        {linked && <LinkAction title={'View payment · ' + shortDate(linked.date)} onPress={() => goTo(linked.plan.id,linked.date)} />}
        {entry && (!linked || linked.plan.standalone) && (
          <DeleteRow title={`Delete ${ENTRY_NOUN[entry.type]}`} onPress={() => askToDelete(entry)} />
        )}
        </>}
        </ScrollView>
        {collapsible && pad && <LinkAction title="Done editing amount" onPress={() => setPad(false)} />}
        {!suggest && (!collapsible || pad || !input) && <NumberPad
          compact={type === 'expense'}
          onKey={(key) => setTyped((all) => ({ ...all, [type]: { ...all[type], input: pressKey(all[type].input, key) } }))}
        />}
        </>}
      </Sheet>
      {split && <AllocationSheet plan={split.due.plan} focus={split.due.date} draft={expense} edit={entry} existing={split.existing}
        close={() => setSplit(undefined)} saved={paid => {setMonth(monthOf(paid));sheet.current?.close();}} />}
      {view && <EntrySheet entry={view} onClosed={() => { edit(undefined); showReview(false); }} />}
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

function IconPicker({ selected, select }: { selected: ExpenseIcon | null; select: (icon: ExpenseIcon | null) => void }) {
  const colors = useColors();
  return (
    <View style={[styles.icons, { backgroundColor: colors.card }]}>
      {EXPENSE_ICONS.map((name) => (
        <Touch key={name} role="button" accessibilityLabel={name} accessibilityState={{ selected: selected === name }}
          onPress={() => select(selected === name ? null : name)}
          style={[styles.icon, { backgroundColor: selected === name ? colors.ink : colors.bg }]}>
          <Icon name={name} color={selected === name ? 'onInk' : 'ink'} />
        </Touch>
      ))}
    </View>
  );
}

function ScanButton({ onPress }: { onPress: () => void }) {
  return (
    <Touch
      role="button"
      onPress={onPress}
      style={[styles.scan, { backgroundColor: useColors().card }]}
    >
      <Icon name="photo-camera" size={22} />
      <Txt weight={500}>Scan receipt</Txt>
    </Touch>
  );
}

// On a short phone the number pad gives way, not the amount.
const styles = StyleSheet.create({
  icons: { flexDirection: 'row', justifyContent: 'space-around', padding: 8, borderRadius: 20 },
  icon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  amount: { flex: 1, minHeight: 60, justifyContent: 'center' },
  scan: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 44,
    borderRadius: 22,
    paddingHorizontal: 18,
    marginBottom: 0,
  },

});
