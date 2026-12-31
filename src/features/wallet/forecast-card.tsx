import { router } from 'expo-router';
import { use, useMemo, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { fromIsoDate, shortDate } from '../../domain/date';
import { forecast } from '../../domain/forecast';
import { remaining } from '../../domain/dues';
import { shift } from '../../domain/payday';
import { useWallet } from '../../state/wallet';
import { useColors } from '../../ui/theme';
import { Amount } from '../../ui/amount';
import { Card, Pill } from '../../ui/controls';
import { Icon } from '../../ui/icon';
import { Sheet, type SheetHandle } from '../../ui/sheet';
import { Note, Txt } from '../../ui/text';
import { Touch } from '../../ui/touch';
import { SelectDue } from '../outside/use-outside-taps';
import { styles } from '../overview/report';
import { Line, PaydaySheet, short } from './payday-sheet';
import { Purchase } from './purchase';
import { useMoney } from './use-money';

export function ForecastCard() {
  const colors = useColors();
  const { entries, plans, payday, day, hidden } = useWallet();
  const [page, open] = useState<'settings'|'plan'|'daily'|'purchase'>();
  const settings = payday && payday !== 'skip' ? payday : undefined;
  const info = useMemo(() => settings && !settings.hidden ? forecast(entries,plans,settings,day) : undefined,
    [entries,plans,settings,day]);
  const { fixed, spoken } = useMoney();
  const select = use(SelectDue);
  const ref = useRef<SheetHandle>(null);
  if ((payday === 'skip' || settings?.hidden) && page !== 'settings') return null;
  const next = info?.next;
  const days = info?.days ?? 0;
  const today = next === day;
  const shortfall = !hidden && !!info && info.left < 0;
  const period = next ? 'Payday · ' + short(next) : 'Until ' + (info?.end ? short(info.end) : '');
  const count = days + (days === 1 ? ' day' : ' days');
  const range = info?.end ? short(day) + ' – ' + short(info.end) : '';
  const daily = page === 'daily';
  const purchase = page === 'purchase';
  return <>
    <Touch role="button" onPress={() => open(days && !hidden ? 'plan' : 'settings')}>
      <Card>
        {info && days ? <>
          <View style={styles.line}>
            <Txt allowFontScaling size={15} weight={600} style={styles.fill}>{period}</Txt>
            <Txt size={14} color="label">{count} left</Txt><Icon name="chevron-right" size={17} />
          </View>
          <View style={[styles.split,{ marginTop:10 }]}>
            <View style={styles.fill}>
              <Amount center text={fixed(info.daily)} spoken={spoken} />
              <Txt size={13} color="label" style={styles.centered}>Daily spending</Txt>
            </View>
            <View style={{ width:1, backgroundColor:colors.line, opacity:0.55 }} />
            <View style={styles.fill}>
              <Amount center text={fixed(Math.abs(info.left))} spoken={spoken} color={shortfall ? 'red' : 'ink'} />
              <Txt size={13} style={styles.centered} color={shortfall ? 'red' : 'label'}>{shortfall ? 'Shortfall' : 'After dues'}</Txt>
            </View>
          </View>
          {!hidden && info.unpaid > 0 && <Txt size={14} color="label" style={{marginTop:10}}>
            {fixed(info.unpaid)} reserved for {info.items.length} {info.items.length === 1 ? 'payment' : 'payments'}
            {info.items.some(d => d.date < day) ? ' including overdue amounts' : ''}
          </Txt>}
        </> : <View style={styles.line}>
          <Icon name="dues" />
          <View style={styles.fill}>
            <Txt allowFontScaling weight={600}>{today ? 'Payday is today' : settings ? 'Choose your next payday' : 'Set your payday'}</Txt>
            <Txt size={14} color="label">{today ? 'Review your budget for the next cycle' : 'Estimate your daily spending'}</Txt>
          </View>
          <Icon name="chevron-right" size={18} />
        </View>}
      </Card>
    </Touch>
    {page === 'settings' && <PaydaySheet todayReview={today} close={() => open(undefined)} />}
    {info && !!days && !hidden && (page === 'plan' || daily || purchase) &&
      <Sheet ref={ref} title={purchase ? 'Can I afford it?' : daily ? 'Daily estimate' : next ? 'Until payday' : 'Until month-end'}
        action="Done" onAction={() => purchase ? open('plan') : ref.current?.close()} onClosed={() => open(undefined)} tall pullContent={false}
        onBack={daily || purchase ? () => open('plan') : undefined} hideCancel>
        {purchase ? <Purchase left={info.left} /> : <ScrollView key={page} contentContainerStyle={styles.stack}>
          <Card>
            <Txt>{daily ? 'Estimated daily spending' : shortfall ? 'Shortfall' : 'Left after scheduled dues'}</Txt>
            <Amount text={fixed(daily ? info.daily : Math.abs(info.left))} size={30} line={44} color={shortfall ? 'red' : 'ink'} />
            <Txt color="label" size={14}>{range} · {count} including today</Txt>
          </Card>
          {daily ? <>
            <Card>
              <Line title="After scheduled dues" value={fixed(info.left)} />
              <Line title="Spending days" value={'÷ ' + days} />
              <Line title="Per day, rounded down" value={fixed(info.daily)} />
            </Card>
            <Card>
              <View style={styles.line}>
                {Array.from({length:Math.min(days,7)},(_,i) => {
                  const d = fromIsoDate(shift(day,i));
                  return <View key={i} style={{ flex:1,alignItems:'center' }}>
                    <Txt size={13} color="label">{'SMTWTFS'[d.getDay()]}</Txt><Txt weight={600}>{d.getDate()}</Txt>
                  </View>;
                })}
              </View>
              {days > 7 && <Txt size={14} color="label">First 7 of {days} spending days</Txt>}
            </Card>
            <Note>The estimate updates as you spend. Allow for costs you haven’t recorded yet.</Note>
          </> : <>
            <Card>
              <Line title="Available balance" value={fixed(info.balance)} />
              <Line title="Unpaid dues" value={fixed(-info.unpaid)} />
              <Line title="Daily estimate" value={fixed(info.daily)} open={() => open('daily')} />
            </Card>
            {shortfall && <Txt color="red">Your recorded balance won’t cover all scheduled payments.</Txt>}
          </>}
          <Pill title={daily ? 'Try a purchase' : 'Can I afford it?'} onPress={() => open('purchase')} />
          {!daily && <>
            <Txt weight={600}>{next ? 'Due before payday' : 'Due through month-end'}</Txt>
            <Card>
              {!info.items.length && <Txt>{next ? 'No dues before payday' : 'No dues through month-end'}</Txt>}
              {info.items.map(({plan,date}) => <Line key={plan.id + date} title={plan.name + ' · ' + shortDate(date)}
                value={fixed(remaining(plan,date.slice(0,7)))} open={() => {
                  ref.current?.close();
                  select({id:plan.id,date,tap:Date.now()});
                  router.navigate('/dues');
                }} />)}
            </Card>
            <Note>Only recorded dues are included. Your balance changes when you pay. Future income is excluded.</Note>
            <Card><Line title="Payday settings" open={() => open('settings')} /></Card>
          </>}
        </ScrollView>}
      </Sheet>}
  </>;
}
