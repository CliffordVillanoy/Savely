import { useRouter } from 'expo-router';
import { useMemo, useState, type ComponentProps, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { monthOf, today } from '../../domain/date';
import { goalLeft } from '../../domain/goal';
import { walletMonth } from '../../domain/wallet';
import { useWallet } from '../../state/wallet';
import { Card, IconButton } from '../../ui/controls';
import { Screen } from '../../ui/screen';
import { Stat } from '../../ui/stat';
import { useTabBarSpace } from '../../ui/tab-bar';
import { Txt } from '../../ui/text';
import { Touch } from '../../ui/touch';
import { BackupCard } from './backup-card';
import { EntrySheet } from './entry-sheet';
import { MonthBar } from './month-bar';
import { MoveSheet } from './move-sheet';
import { TotalCard } from './total-card';
import { useMoney } from './use-money';

export function WalletScreen() {
  const router = useRouter();
  const { entries, goals, month } = useWallet();
  const { money, hidden, spoken } = useMoney();
  const totals = useMemo(() => walletMonth(entries, month), [entries, month]);
  const [open, setOpen] = useState<'new entry' | 'move' | null>(null);
  const canMove = month === monthOf(today()) && totals.extra > 0 && goals.some((goal) => goalLeft(goal) > 0);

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
        <BackupCard />
        <TotalCard totals={totals} onAdd={() => setOpen('new entry')} />
        <View style={styles.pair}>
          <Tile name="Extra" text={money(totals.extra)} spoken={spoken} roll>
            {canMove && (
              <IconButton
                icon="goal"
                size={22}
                label="Move Extra to a goal"
                onPress={() => setOpen('move')}
                style={styles.move}
              />
            )}
          </Tile>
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
      {open === 'new entry' && <EntrySheet onClosed={() => setOpen(null)} />}
      {open === 'move' && <MoveSheet onClosed={() => setOpen(null)} />}
    </Screen>
  );
}

function Tile({ children, ...stat }: ComponentProps<typeof Stat> & { children?: ReactNode }) {
  return (
    <Card style={styles.tile}>
      <Stat {...stat} />
      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  scroll: { marginHorizontal: -16 },
  content: { paddingHorizontal: 16, gap: 12 },
  pair: { flexDirection: 'row', gap: 12 },
  tile: { flex: 1 },
  move: { position: 'absolute', top: 4, right: 4 },
  expenses: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  seeAll: { height: 44, paddingHorizontal: 8, justifyContent: 'center' },
});
