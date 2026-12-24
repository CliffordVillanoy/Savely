import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet } from 'react-native';
import { fullDate } from '../../domain/date';
import { newestFirst } from '../../domain/entry';
import type { Goal, Saving } from '../../domain/goal';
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
  const [open, setOpen] = useState<'goal' | 'new saving' | Saving | null>(null);
  const savings = [...goal.savings].sort(newestFirst);

  return (
    <Screen>
      <TitleBar
        title={goal.name}
        back="Back to goals"
        onBack={() => router.back()}
        right={<IconButton icon="edit" size={20} label="Edit goal" onPress={() => setOpen('goal')} />}
      />
      <GoalCard goal={goal} onAdd={() => setOpen('new saving')} />
      <FlatList
        data={savings}
        keyExtractor={(saving) => String(saving.id)}
        renderItem={({ item, index }) => (
          <EditRow
            name={fullDate(item.date)}
            detail={item.entryId ? 'Extra' : undefined}
            amount={formatPeso(item.cents)}
            first={index === 0}
            last={index === savings.length - 1}
            onPress={() => setOpen(item)}
          />
        )}
        ListHeaderComponent={
          savings.length ? (
            <Txt size={15} line={20} weight={600} role="heading" style={styles.heading}>
              Savings
            </Txt>
          ) : undefined
        }
        ListEmptyComponent={
          <Txt color="label" style={styles.empty}>
            No savings yet
          </Txt>
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: useTabBarSpace() }}
      />
      {open === 'goal' ? (
        <GoalSheet
          goal={goal}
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
  heading: { marginHorizontal: 16, marginBottom: 8 },
  empty: { textAlign: 'center', paddingTop: 120 },
});
