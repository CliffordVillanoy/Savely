import { useRef, useState } from 'react';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { billDate } from '../../domain/bill';
import { addMonths, dayHeading, lastDay, monthOf, shortDate } from '../../domain/date';
import { forecast } from '../../domain/forecast';
import { frequencies, nextPayday, shift, type Frequency, type Payday } from '../../domain/payday';
import { useWallet } from '../../state/wallet';
import { Card, Pill } from '../../ui/controls';
import { Fields } from '../../ui/fields';
import { Icon } from '../../ui/icon';
import { Sheet, type SheetHandle } from '../../ui/sheet';
import { Note, Txt } from '../../ui/text';
import { Touch } from '../../ui/touch';
import { LinkAction } from '../dues/payment-ui';
import { styles } from '../overview/report';
import { DateField } from './due-date-field';
import { useMoney } from './use-money';

export function Line({ title,value,open }: {title:string; value?:string; open?:()=>void}) {
  const { width, fontScale } = useWindowDimensions();
  const stacked = value && (width / fontScale < 285 || title.length + value.length > 37);
  const content = <>
    {stacked ? <View style={{ flex:1, paddingVertical:6 }}>
      <Txt allowFontScaling size={14} color="label">{title}</Txt>
      <Txt allowFontScaling size={15} weight={600}>{value}</Txt>
    </View> : <>
      <Txt allowFontScaling size={15} style={{ flex:1 }}>{title}</Txt>
      {!!value && <Txt allowFontScaling size={15} weight={600} style={{ flexShrink:1, maxWidth:'58%', textAlign:'right' }}>{value}</Txt>}
    </>}
    {open && <Icon name="chevron-right" size={18} />}
  </>;
  const style = [styles.line,{ minHeight:48 }];
  return open ? <Touch role="button" onPress={open} style={style}>{content}</Touch> : <View style={style}>{content}</View>;
}

export const short = (date: string) => shortDate(date).split(',')[0];
const ordinal = (date:string) => {
  const n = Number(date.slice(8));
  return n + ((n < 11 || n > 13) && ['','st','nd','rd'][n%10] || 'th');
};
function describe({frequency,dates}: Payday) {
  if (frequency === 'Weekly') return dayHeading(dates[0]).split(',')[0];
  if (frequency === 'Monthly' || frequency === 'Twice a month') return dates.map(ordinal).join(' and ');
  return dates.map(short).join(' and ');
}

function initial(frequency:Frequency, now:string): Payday {
  const twice = frequency === 'Twice a month';
  const month = monthOf(now);
  const dates = twice ? [15,30].map(d => billDate(lastDay(month) < d ? addMonths(month,1) : month,d)) :
    frequency === 'Custom dates' ? [shift(now,7),shift(now,21)] :
    frequency === 'No fixed payday' ? [] : [shift(now,7)];
  return {frequency, dates};
}

export function PaydaySheet({ close, todayReview=false }: {close:()=>void; todayReview?:boolean}) {
  const { payday, savePayday, day, entries, plans } = useWallet();
  const current = payday && payday !== 'skip' ? payday : undefined;
  const [page, go] = useState<'manage'|'choose'|'edit'|'review'|'today'>(todayReview ? 'today' : current ? 'manage' : 'choose');
  const [draft, set] = useState(current ?? initial('Twice a month',day));
  const { frequency, dates } = draft;
  const monthly = frequency === 'No fixed payday';
  const twice = frequency === 'Twice a month';
  const custom = frequency === 'Custom dates';
  const weekly = frequency === 'Weekly';
  const { fixed, hidden } = useMoney();
  const ref = useRef<SheetHandle>(null);
  const { next,days,end,left,daily,balance } = forecast(entries,plans,draft,day);
  const invalid = (!monthly && !next) || (twice && dates[0].slice(8) >= dates[1].slice(8)) ||
    (custom && (dates[0] < day || dates[1] <= dates[0]));
  function choose(f:Frequency) {
    set(current?.frequency === f ? current : initial(f,day));
    go('edit');
  }
  function save(value:Payday|'skip') {
    const message = value === 'skip' ? '' : value.hidden ? 'Daily estimate hidden' :
      next ? 'Payday set for ' + short(next) : 'Planning through ' + short(end!);
    ref.current?.store(() => savePayday(value,message),'Payday could not be saved.');
  }
  const skip = !current && <LinkAction title="Skip for now" onPress={() => save('skip')} />;
  const title = page === 'manage' ? 'Payday settings' : page === 'review' ? 'Review payday' : page === 'edit' ?
    monthly ? 'Monthly planning' : frequency : 'Payday';
  const back = page === 'review' ? () => go('edit') : page === 'edit' ? () => go('choose') :
    page === 'choose' && current ? () => { set(current); go('manage'); } : undefined;
  const later = nextPayday(draft,shift(day,1));
  return <Sheet ref={ref} title={title} tall pullContent={false} action="" onAction={() => {}} onClosed={close} onBack={back}>
    <ScrollView key={page} contentContainerStyle={styles.stack}>
      {page === 'today' ? <>
        <Card>
          <Txt>Current balance</Txt>
          <Txt size={28} line={40} weight={700}>{fixed(balance)}</Txt>
          {later && <Txt>Next scheduled payday · {shortDate(later)}</Txt>}
        </Card>
        <Note>Review your monthly budget when you receive your pay. Savely won’t add income automatically.</Note>
        <LinkAction title="Payday settings" onPress={() => go('manage')} />
        <LinkAction title="Remind me later" onPress={() => ref.current?.close()} />
      </> : page === 'manage' ? <>
        <Card>
          <Line title="Pay schedule" value={frequency} open={() => go('choose')} />
          {!monthly && <Line title="Paydays" value={describe(draft)} open={() => choose(frequency)} />}
        </Card>
        <Note>{next ? 'Next payday · ' + shortDate(next) : monthly ? 'Plan through the last day of each month.' : 'Choose your next payday.'}</Note>
        <Card>
          {!monthly && <Line title="Switch to month-end" open={() => choose('No fixed payday')} />}
          <Line title={draft.hidden ? 'Show daily estimate' : 'Hide daily estimate'} open={() => draft.hidden ?
            save({...draft,hidden:false}) : ref.current?.ask({ title:'Hide the daily estimate?',
              note:'Your balance, expenses and dues will stay the same. Turn it back on in Settings under Payday.',
              yes:'Hide estimate',no:'Cancel',onYes:()=>save({...draft,hidden:true}),calm:true })} />
        </Card>
      </> : page === 'choose' ? <>
        <Txt size={22} line={30} weight={700}>When do you get paid?</Txt>
        <Note>Choose a schedule to estimate how much you can spend each day.</Note>
        <Card>{frequencies.slice(0,-1).map(f => <Line key={f} title={f} open={() => choose(f)} />)}</Card>
        <Card><Line title="No fixed payday" open={() => choose('No fixed payday')} />
          <Txt color="label" size={14}>Plan through the end of the month</Txt></Card>
        {skip}
      </> : <>
        {page === 'review' ? <Card><Line title="Schedule" value={frequency} /><Line title="Paydays" value={describe(draft)} /></Card> :
          monthly ? <Txt weight={700}>Plan until month-end</Txt> : <>
          <Fields>{dates.map((date,i) => <DateField key={i} value={date}
            display={weekly ? describe(draft) : twice || frequency === 'Monthly' ? ordinal(date) : undefined}
            earliest={custom || frequency === 'Every two weeks' ? day : undefined}
            name={twice ? i ? 'Second payday' : 'First payday' : i ? 'Following payday' : weekly ? 'Payday' : frequency === 'Monthly' ? 'Day of month' : 'Next payday'}
            onChange={value => set({...draft,dates:dates.map((d,index)=>index === i ? value : d)})} />)}</Fields>
          <Note>{weekly ? 'Every ' + describe(draft) : custom ? 'Only the dates you choose will be used.' :
            frequency === 'Every two weeks' ? 'Repeats every 14 days.' : describe(draft) + ' each month. Shorter months use the last day.'}</Note>
        </>}
        {invalid ? <Txt color="red">Choose upcoming dates in order, with different paydays.</Txt> :
          <Card>
            <Line title={next ? 'Next payday' : 'Planning through'} value={shortDate(next ?? end!)} />
            {days ? <>
              <Txt color="label" size={14}>{days} spending {days === 1 ? 'day' : 'days'}, including today</Txt>
              <Line title={!hidden && left < 0 ? "Shortfall" : "After scheduled dues"} value={fixed(Math.abs(left))} />
              <Line title="Daily estimate" value={fixed(daily)} />
            </> : <Txt>Payday is today. Review your budget.</Txt>}
          </Card>}
        <Note>Payday only changes your estimate. Record income separately.</Note>
        <Pill disabled={invalid} title={monthly ? 'Use month-end' : page === 'review' ? 'Save schedule' : twice ? 'Next' : 'Save'}
          onPress={() => twice && page === 'edit' ? go('review') : save({frequency,dates})} />
        {page === 'review' && <LinkAction title="Edit dates" onPress={() => go('edit')} />}
        {monthly && skip}
      </>}
    </ScrollView>
  </Sheet>;
}
