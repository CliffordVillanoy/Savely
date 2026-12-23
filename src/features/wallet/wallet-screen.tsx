import { useRouter } from 'expo-router';
import { useMemo, useState, type ComponentProps } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { walletMonth } from '../../domain/wallet';
import { useWallet } from '../../state/wallet';
import { Card } from '../../ui/controls';
import { Screen } from '../../ui/screen';
import { Stat } from '../../ui/stat';
import { useTabBarSpace } from '../../ui/tab-bar';
import { Txt } from '../../ui/text';
import { Touch } from '../../ui/touch';
import { EntrySheet } from './entry-sheet';
import { MonthBar } from './month-bar';
import { TotalCard } from './total-card';
import { useMoney } from './use-money';

export function WalletScreen() {
  const router = useRouter();
  const { entries, month } = useWallet();
  const { money, hidden, spoken } = useMoney();
  const totals = useMemo(() => walletMonth(entries, month), [entries, month]);
  const [adding, setAdding] = useState(false);

  // Colors must not give a hidden amount away.
  const overspentColor = hidden ? 'ink' : totals.overspent ? 'red' : 'zero';
  const carriedColor = !hidden && totals.carriedOver < 0 ? 'red' : 'ink';

  return (
    <Screen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: useTabBarSpace() }]}
      >
        <MonthBar />
        <TotalCard totals={totals} onAdd={() => setAdding(true)} />
        <View style={styles.pair}>
          <Tile name="Extra" text={money(totals.extra)} spoken={spoken} roll />
          <Tile name="Overspent" text={money(totals.overspent)} spoken={spoken} color={overspentColor} roll />
        </View>
        <View style={styles.pair}>
          <Tile name="Monthly budget" text={money(totals.budget)} spoken={spoken} />
          <Tile name="Carried over" text={money(totals.carriedOver)} spoken={spoken} color={carriedColor} />
        </View>
        <Card style={styles.expenses}>
          <Stat name="Expenses" nameColor="expenses" color="expenses" text={money(totals.expenses)} spoken={spoken} />
          <Touch
            role="button"
            accessibilityLabel="See all expenses"
            onPress={() => router.navigate('/expenses')}
            style={styles.seeAll}
          >
            <Txt weight={500}>See all</Txt>
          </Touch>
        </Card>
      </ScrollView>
      {adding && <EntrySheet onClosed={() => setAdding(false)} />}
    </Screen>
  );
}

function Tile(props: ComponentProps<typeof Stat>) {
  return (
    <Card style={styles.tile}>
      <Stat {...props} />
    </Card>
  );
}

const styles = StyleSheet.create({
  scroll: { marginHorizontal: -16 },
  content: { paddingHorizontal: 16, gap: 12 },
  pair: { flexDirection: 'row', gap: 12 },
  tile: { flex: 1 },
  expenses: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  seeAll: { height: 44, paddingHorizontal: 8, justifyContent: 'center' },
});
