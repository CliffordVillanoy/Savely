import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { MAX_GOALS, savedOf, type Goal } from '../../domain/goal';
import { formatPeso } from '../../domain/money';
import { useGoals } from '../../state/goals';
import { Amount } from '../../ui/amount';
import { Card, IconButton, Pill } from '../../ui/controls';
import { Icon } from '../../ui/icon';
import { Screen } from '../../ui/screen';
import { useTabBarSpace } from '../../ui/tab-bar';
import { Txt } from '../../ui/text';
import { GoalCard } from './goal-card';
import { GoalSheet } from './goal-sheet';
import { SavingSheet } from './saving-sheet';

export function GoalsScreen() {
  const router = useRouter();
  const { goals } = useGoals();
  const [creating, setCreating] = useState(false);
  const paddingBottom = useTabBarSpace();
  const [hidden, setHidden] = useState(false);
  const [saving, setSaving] = useState<Goal>();
  const [late, setLate] = useState<Goal>();
  const active: Goal[] = [];
  const completed: Goal[] = [];
  let total = 0;
  for (const goal of goals) {
    const saved = savedOf(goal.savings);
    if (saved >= goal.price) completed.push(goal);
    else {
      active.push(goal);
      total += saved;
    }
  }
  const card = (goal: Goal) => (
    <GoalCard key={goal.id} goal={goal} hidden={hidden} onView={() => router.navigate(`/goal/${goal.id}`)}
      onAdd={() => setSaving(goal)} onReschedule={() => setLate(goal)} />
  );

  return (
    <Screen>
      <View style={styles.header}>
        <Txt size={28} line={34} weight={700} role="heading" style={{ flex: 1 }}>Goals</Txt>
        <Txt color="label" size={15}>{goals.length} of {MAX_GOALS} goals</Txt>
        {goals.length > 0 && goals.length < MAX_GOALS && (
          <IconButton icon="add" label="New goal" size={40} onPress={() => setCreating(true)} />
        )}
      </View>
      {goals.length ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          style={styles.scroll}
          contentContainerStyle={[styles.content, { paddingBottom }]}
        >
          <Card>
            <View style={styles.label}>
              <Txt size={15} color="label">Saved in active goals</Txt>
              <IconButton icon={hidden ? 'eye-crossed' : 'eye-open'} size={19} color="label"
                label={hidden ? 'Show goal amounts' : 'Hide goal amounts'} style={{ marginVertical: -11 }}
                onPress={() => setHidden(!hidden)} />
            </View>
            <Amount text={hidden ? '₱••••' : formatPeso(total, true)} spoken={hidden ? 'Amount hidden' : undefined}
              size={38} line={48} smallDecimals roll={!hidden} />
          </Card>
          {active.map(card)}
          {completed.length > 0 && <Txt role="heading" weight={600} style={{ marginLeft: 12 }}>Completed</Txt>}
          {completed.map(card)}
        </ScrollView>
      ) : (
        <View style={[styles.empty, { paddingBottom }]}>
          <Icon name="goal" size={60} color="goal" />
          <Txt size={22} line={28} weight={600} role="heading" style={styles.none}>
            No goals yet
          </Txt>
          <Txt>What are you saving for?</Txt>
          <View style={styles.first}>
            <Pill title="+ New goal" label="New goal" onPress={() => setCreating(true)} />
          </View>
        </View>
      )}
      {saving && <SavingSheet goal={saving} onClosed={() => setSaving(undefined)} />}
      {late && <GoalSheet goal={late} reschedule onClosed={() => setLate(undefined)} />}
      {creating && <GoalSheet onClosed={() => setCreating(false)} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { marginHorizontal: -16 },
  content: { flexGrow: 1, paddingHorizontal: 16, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', height: 56, gap: 12 },
  label: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6 },
  none: { marginTop: 10 },
  first: { marginTop: 16 },
});
