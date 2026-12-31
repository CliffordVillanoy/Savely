import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { monthName, monthOf } from '../../domain/date';
import { newestFirst, type Entry } from '../../domain/entry';
import { posted } from '../../domain/wallet-analytics';
import { Transaction } from './transaction';
import { walletMonth } from '../../domain/wallet';
import { savingsGap } from '../../domain/planning';
import { useWallet } from '../../state/wallet';
import { Card } from '../../ui/controls';
import { Screen } from '../../ui/screen';
import { Amount } from '../../ui/amount';
import { Icon } from '../../ui/icon';
import { useColors } from '../../ui/theme';
import { useTabBarSpace } from '../../ui/tab-bar';
import { Txt } from '../../ui/text';
import { Touch } from '../../ui/touch';
import { ForecastCard } from './forecast-card';
import { BackupCard } from './backup-card';
import { EntrySheet } from './entry-sheet';
import { MonthBar } from './month-bar';
import { TotalCard } from './total-card';
import { useMoney } from './use-money';

export function WalletScreen() {
  const router = useRouter();
  const { entries, month, day:now } = useWallet();
  const { fixed, hidden, spoken } = useMoney();
  const colors = useColors();
  const [editing, edit] = useState<Entry | 'new' | null>(null);
  const current = monthOf(now);
  const totals = useMemo(() => walletMonth(entries, month), [entries, month]);
  const rows = useMemo(() => posted(entries,month,now),[entries,month,now]);
  const activity = useMemo(() => walletMonth(rows,month),[rows,month]);
  const recent = useMemo(() => rows.filter(entry => entry.type === 'expense')
    .sort(newestFirst).slice(0, 3), [rows]);
  const period = month === current ? 'This month' : monthName(month).split(' ')[0];

  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false} style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: useTabBarSpace() }]}>
        <MonthBar />
        <BackupCard />
        <TotalCard totals={totals} posted={activity} onAdd={() => edit('new')} />
        {!hidden && savingsGap(totals) > 0 && <Touch role="button" onPress={() => router.push({pathname:'/expenses',params:{type:'savings'}})}>
          <Card>
            <Txt color="red" weight={600}>{fixed(savingsGap(totals))} savings shortfall</Txt>
            <Txt size={14}>Your savings exceed the money left after expenses. Review savings ›</Txt>
          </Card>
        </Touch>}
        <View style={styles.pair}>
          {(['savings', 'expenses'] as const).map((key) => (
            <Touch key={key} role="button" style={styles.tile}
              accessibilityLabel={`${key}, ${period}, ${spoken ?? fixed(activity[key])}, view analytics`}
              onPress={() => router.push({pathname:'/analytics',params:{metric:key,month}})}>
            <Card style={[styles.tile, { backgroundColor: key === 'savings' ? colors.savingsFill : colors.expensesFill }]}>
              <View style={styles.heading}>
                <Txt color="summaryText" size={15} line={20}>{key === 'savings' ? 'Savings' : 'Expenses'}</Txt>
                <Icon name="chevron-right" size={15} color="summaryText" />
              </View>
              <Txt color="summaryText" size={13} line={18}>{period}</Txt>
              <Amount color="summaryText" text={fixed(activity[key])} spoken={spoken} style={{ marginTop: 'auto' }} roll />
            </Card></Touch>
          ))}
        </View>
        {month === current && <ForecastCard />}
        <View style={styles.recent}>
          <View style={styles.heading}>
            <Txt role="heading" weight={600}>Recent Expenses</Txt>
            <Touch role="button" accessibilityLabel="See all expenses" onPress={() => router.navigate('/expenses')} style={styles.see}>
              <Txt size={15} weight={500}>See all</Txt>
            </Touch>
          </View>
          {!recent.length && <Txt color="label" style={styles.empty}>{month < current ? 'No expenses' : 'No expenses yet'}</Txt>}
          {recent.map(entry => <Transaction key={entry.id} entry={entry} pill edit={hidden ? undefined : () => edit(entry)} />)}
        </View>
      </ScrollView>
      {editing && <EntrySheet entry={editing === 'new' ? undefined : editing} onClosed={() => edit(null)} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { marginHorizontal: -16 },
  content: { paddingHorizontal: 16, gap: 12 },
  pair: { flexDirection: 'row', gap: 10 },
  tile: { flex: 1, height: 112 },
  recent: { gap: 6 },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  see: { height: 44, justifyContent: 'center' },
  empty: { textAlign: 'center', paddingVertical: 24 },
});
