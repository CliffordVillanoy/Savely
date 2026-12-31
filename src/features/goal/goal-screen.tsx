import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';
import { monthName, shortDate } from '../../domain/date';
import { savingsByMonth, type Goal, type Saving } from '../../domain/goal';
import { formatPeso } from '../../domain/money';
import { useGoals } from '../../state/goals';
import { IconButton } from '../../ui/controls';
import { EditRow } from '../../ui/edit-row';
import { Screen, TitleBar } from '../../ui/screen';
import { useTabBarSpace } from '../../ui/tab-bar';
import { Txt } from '../../ui/text';
import { GoalCard } from './goal-card';
import { GoalSheet } from './goal-sheet';
import { SavingSheet } from './saving-sheet';

export function GoalScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { goals } = useGoals();
  const found = goals.find((goal) => String(goal.id) === id);
  // A deleted goal stays visible until its sheet has closed and the screen slides away.
  const [shown, setShown] = useState(found);
  if (found && found !== shown) setShown(found);
  const goal = found ?? shown;
  return goal ? <OneGoal goal={goal} deleted={!found} /> : null;
}

function OneGoal({ goal, deleted }: { goal: Goal; deleted: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState<'goal' | 'reschedule' | 'new saving' | Saving | null>(null);
  const sections = savingsByMonth(goal.savings);

  return (
    <Screen>
      <TitleBar
        title={goal.name}
        back="Back to goals"
        onBack={() => router.back()}
        right={<IconButton icon="edit" size={20} label="Edit goal" onPress={() => setOpen('goal')} />}
      />
      <SectionList
        sections={sections}
        stickySectionHeadersEnabled={false}
        keyExtractor={(saving) => String(saving.id)}
        ListHeaderComponent={
          <>
            <GoalCard goal={goal} onAdd={() => setOpen('new saving')} onReschedule={() => setOpen('reschedule')} />
            <Txt weight={600} role="heading" style={styles.heading}>Savings history</Txt>
          </>
        }
        renderSectionHeader={({ section }) => (
          <View style={styles.month}>
            <Txt size={15} color="label" weight={600}>{monthName(section.key)}</Txt>
            <Txt size={15} weight={600} color="goal">+{formatPeso(section.total)}</Txt>
          </View>
        )}
        renderItem={({ item, index, section }) => (
          <EditRow
            name={shortDate(item.date).split(',')[0]}
            detail={item.entryId ? 'Wallet' : undefined}
            amount={`+${formatPeso(item.cents)}`}
            first={index === 0}
            last={index === section.data.length - 1}
            onPress={() => setOpen(item)}
          />
        )}
        ListEmptyComponent={
          <Txt color="label" style={styles.empty}>
            No savings yet
          </Txt>
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: useTabBarSpace() }}
      />
      {open === 'goal' || open === 'reschedule' ? (
        <GoalSheet
          goal={goal}
          reschedule={open === 'reschedule'}
          onClosed={() => {
            setOpen(null);
            if (deleted) router.back();
          }}
        />
      ) : (
        open && (
          <SavingSheet goal={goal} saving={open === 'new saving' ? undefined : open} onClosed={() => setOpen(null)} />
        )
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { marginHorizontal: 12, marginTop: 20 },
  month: { flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: 12, marginTop: 14, marginBottom: 8 },
  empty: { textAlign: 'center', paddingTop: 120 },
});
