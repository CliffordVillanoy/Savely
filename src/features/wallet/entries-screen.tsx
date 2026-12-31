import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { SectionList, StyleSheet } from 'react-native';
import { dayHeading, monthName, monthOf, today } from '../../domain/date';
import { entriesByDay, type Entry, type EntryType } from '../../domain/entry';
import { walletMonth } from '../../domain/wallet';
import { useWallet } from '../../state/wallet';
import { Amount } from '../../ui/amount';
import { Card, Segmented } from '../../ui/controls';
import { EditRow } from '../../ui/edit-row';
import { Screen, TitleBar } from '../../ui/screen';
import { useTabBarSpace } from '../../ui/tab-bar';
import { Txt } from '../../ui/text';
import { EntrySheet } from './entry-sheet';
import { Transaction } from './transaction';
import { EyeButton } from './eye-button';
import { useMoney } from './use-money';

const LISTS = [
  { value: 'expense', title: 'Expenses', color: 'expenses', total: 'expenses', empty: 'No expenses' },
  { value: 'savings', title: 'Savings', color: 'savings', total: 'savings', empty: 'No savings' },
  { value: 'budget', title: 'Monthly budget', color: 'ink', total: 'budget', empty: 'No monthly budget', flex: 1.35 },
] as const;

const badgeOf = ({ billId, goalId }: Entry) =>
  billId
    ? ({ icon: 'event-repeat', spoken: 'every month' } as const)
    : goalId
      ? ({ icon: 'goal', spoken: 'linked to a goal' } as const)
      : undefined;

/** Every expense, saving or budget entry of the chosen month. Tapping one edits it. */
export function EntriesScreen() {
  const router = useRouter();
  const { entries, month, day } = useWallet();
  const { fixed, spoken, hidden } = useMoney();
  const initial = useLocalSearchParams<{type?:string}>().type;
  const [type, setType] = useState<EntryType>(initial === 'savings' ? 'savings' : 'expense');
  const [editing, setEditing] = useState<Entry | null>(null);

  const list = LISTS.find(({ value }) => value === type)!;
  const total = useMemo(() => walletMonth(type === 'budget' ? entries : entries.filter(e => e.date <= day), month)[list.total], [entries, month, list, type, day]);
  const days = useMemo(
    () => entriesByDay(entries, type, month).map((day) => ({ date: day.date, data: day.entries })),
    [entries, type, month],
  );

  return (
    <Screen>
      <TitleBar title={list.title} color={hidden ? 'ink' : list.color} back="Back to Wallet" onBack={() => router.back()} right={<EyeButton />} />
      <Segmented label="Entries to show" options={LISTS} value={type} onChange={setType} />
      <Card style={styles.total}>
        <Txt>{monthName(month)}</Txt>
        <Amount text={fixed(total)} spoken={spoken} color={hidden ? 'ink' : list.color} end style={styles.fill} />
      </Card>
      <SectionList
        key={type} // each list starts at its top
        sections={days}
        keyExtractor={(entry) => String(entry.id)}
        renderSectionHeader={({ section }) => (
          <Txt size={15} line={20} weight={600} role="heading" style={section === days[0] ? styles.firstDay : styles.day}>
            {type !== 'budget' && section.date > day ? 'Scheduled · ' : ''}{dayHeading(section.date)}
          </Txt>
        )}
        renderItem={({ item, index, section }) => item.type === 'expense' ? (
          <Transaction entry={item} pill edit={hidden ? undefined : () => setEditing(item)} />
        ) : (
          <EditRow
            name={item.label}
            badge={badgeOf(item)}
            amount={fixed(item.cents)}
            spoken={spoken}
            first={index === 0}
            last={index === section.data.length - 1}
            onPress={hidden ? undefined : () => setEditing(item)}
          />
        )}
        ListEmptyComponent={
          <Txt color="label" style={styles.empty}>
            {list.empty + (month >= monthOf(today()) ? ' yet' : '')}
          </Txt>
        }
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: useTabBarSpace(), gap: type === 'expense' ? 6 : 0 }}
      />
      {editing && <EntrySheet entry={editing} onClosed={() => setEditing(null)} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  total: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  day: { marginHorizontal: 16, marginTop: 16, marginBottom: 8 },
  firstDay: { marginHorizontal: 16, marginBottom: 8 },
  empty: { textAlign: 'center', paddingTop: 120 },
});
