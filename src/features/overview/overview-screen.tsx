import { type ComponentRef, useMemo, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { monthName, monthOf, today } from '../../domain/date';
import { formatPeso } from '../../domain/money';
import { annualReport, compareMonths, monthWeeks, spending } from '../../domain/overview';
import { useWallet } from '../../state/wallet';
import { Card, Segmented } from '../../ui/controls';
import { Icon } from '../../ui/icon';
import { Screen } from '../../ui/screen';
import { useTabBarSpace } from '../../ui/tab-bar';
import { Txt } from '../../ui/text';
import { MonthBar } from '../wallet/month-bar';
import { Comparison } from './comparison';
import { Breakdown } from './label-list';
import { Activity } from './month-card';
import { styles } from './report';
import { YearTable } from './year-table';

const periods = [{ value: 'month', title: 'Monthly' }, { value: 'year', title: 'Yearly' }] as const;

export function OverviewScreen() {
  const { month, hidden } = useWallet();
  const [period, setPeriod] = useState<'month' | 'year'>('month');
  const yearly = period === 'year';
  return (
    <Screen>
      <MonthBar yearly={yearly} />
      <Segmented label="Report period" value={period} options={periods} onChange={setPeriod} />
      <Report key={month + period + hidden} yearly={yearly} />
    </Screen>
  );
}

function Report({ yearly }: { yearly: boolean }) {
  const { entries, month, hidden } = useWallet();
  const year = month.slice(0, 4);
  const date = today();
  const name = monthName(month).split(' ')[0];
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [picked, setPicked] = useState(-1);
  const weeks = useMemo(() => monthWeeks(entries, month), [entries, month]);
  const annual = useMemo(() => yearly ? annualReport(entries, year) : null, [entries, year, yearly]);
  const breakdown = useMemo(() => yearly ? null : spending(entries, month, date), [entries, month, date, yearly]);
  const compared = useMemo(() => yearly ? null : compareMonths(entries, month, date), [entries, month, date, yearly]);
  const empty = annual ? !annual.months.length : !weeks.some(w => w.expenses || w.savings);
  const fresh = empty && !entries.some(e => e.type !== 'budget');
  const future = yearly ? year >= date.slice(0, 4) : month >= monthOf(date);
  const note = annual?.savings
    ? monthName(annual.saved.month).split(' ')[0] + ' had the most savings in ' + year + '.'
    : breakdown?.due && month === monthOf(date) ? `Includes ${formatPeso(breakdown.due)} in bills due later this month.` : undefined;

  return (
    <ScrollView ref={scroll} showsVerticalScrollIndicator={false} contentContainerStyle={[styles.stack, { paddingBottom: useTabBarSpace() }]}>
      {empty ? (
        <Blank title={fresh ? 'Your insights start here' : `Nothing in ${yearly ? year : name}${future ? ' yet' : ''}`}
          hint={fresh ? 'Add savings or expenses in Wallet to see your activity.' :
            `Choose another ${yearly ? 'year' : 'month'} to review other entries.`} />
      ) : (
        <>
          <Activity month={month} weeks={weeks} series={annual?.series} picked={picked} onPick={setPicked} note={note} />
          {annual && <YearTable report={annual} onPick={index => {
            setPicked(index);
            scroll.current?.scrollTo({ y: 0 });
          }} />}
          {compared && <Comparison name={name} compared={compared} due={breakdown?.due ?? 0} />}
          {breakdown && (breakdown.total || hidden
            ? <Breakdown report={breakdown} month={month} />
            : <Blank title="No expenses recorded" hint="Your spending breakdown will appear here." />)}
        </>
      )}
    </ScrollView>
  );
}

function Blank({ title, hint }: { title: string; hint: string }) {
  return (
    <Card>
      <View style={{ alignItems: 'center', gap: 8, paddingVertical: 44, paddingHorizontal: 10 }}>
        <Icon name="overview" color="label" size={42} />
        <Txt weight={600} style={styles.centered}>{title}</Txt>
        <Txt size={15} color="label" style={styles.centered}>{hint}</Txt>
      </View>
    </Card>
  );
}
