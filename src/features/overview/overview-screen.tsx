import { useMemo } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { monthName, monthOf, today } from '../../domain/date';
import { compareMonths, labelTotals, monthWeeks, yearTotals } from '../../domain/overview';
import { useWallet } from '../../state/wallet';
import { Screen } from '../../ui/screen';
import { useTabBarSpace } from '../../ui/tab-bar';
import { Txt } from '../../ui/text';
import { MonthBar } from '../wallet/month-bar';
import { Comparison } from './comparison';
import { LabelList } from './label-list';
import { MonthCard } from './month-card';
import { YearTable } from './year-table';

export function OverviewScreen() {
  const { entries, month } = useWallet();
  const year = month.slice(0, 4);
  const weeks = useMemo(() => monthWeeks(entries, month), [entries, month]);
  const totals = useMemo(() => yearTotals(entries, year), [entries, year]);
  const labels = useMemo(() => labelTotals(entries, month), [entries, month]);
  const compared = useMemo(() => compareMonths(entries, month, today()), [entries, month]);
  const [name] = monthName(month).split(' ');

  return (
    <Screen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: useTabBarSpace() }]}
      >
        <MonthBar />
        {weeks.some((week) => week.savings || week.expenses) ? (
          <MonthCard month={month} name={name} weeks={weeks} />
        ) : (
          <Txt color="label" style={[styles.nothing, !!totals.months.length && styles.aboveYear]}>
            Nothing in {name}
            {month >= monthOf(today()) ? ' yet' : ''}
          </Txt>
        )}
        {compared && <Comparison name={name} compared={compared} />}
        {labels.length > 0 && <LabelList labels={labels} />}
        {totals.months.length > 0 && <YearTable year={year} totals={totals} />}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { marginHorizontal: -16 },
  content: { paddingHorizontal: 16, gap: 12 },
  nothing: { textAlign: 'center', paddingTop: 120 },
  aboveYear: { paddingBottom: 120 },
});
