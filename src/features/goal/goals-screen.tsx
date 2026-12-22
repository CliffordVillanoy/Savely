import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { MAX_GOALS } from '../../domain/goal';
import { useGoals } from '../../state/goals';
import { IconButton, Pill } from '../../ui/controls';
import { Icon } from '../../ui/icon';
import { Screen } from '../../ui/screen';
import { useTabBarSpace } from '../../ui/tab-bar';
import { Txt } from '../../ui/text';
import { GoalCard } from './goal-card';
import { GoalSheet } from './goal-sheet';

const PLUS = 56;

export function GoalsScreen() {
  const router = useRouter();
  const { goals } = useGoals();
  const [creating, setCreating] = useState(false);
  const paddingBottom = useTabBarSpace();
  // Centered over the last of the 4 tabs. The tab bar has 16 at its sides and 4 inside.
  const lastTab = (useWindowDimensions().width - 40) / 4;
  const marginRight = 4 + (lastTab - PLUS) / 2;

  return (
    <Screen>
      {goals.length ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          style={styles.scroll}
          contentContainerStyle={[styles.content, { paddingBottom }]}
        >
          <Txt size={20} line={44} weight={600} role="heading" style={styles.count}>
            {goals.length} of {MAX_GOALS} goals
          </Txt>
          {goals.map((goal) => (
            <GoalCard key={goal.id} goal={goal} onView={() => router.navigate(`/goal/${goal.id}`)} />
          ))}
          {/* Rests above the tab bar, and follows the last card when the list is long. */}
          <IconButton
            icon="add"
            label="New goal"
            size={PLUS}
            disabled={goals.length >= MAX_GOALS}
            onPress={() => setCreating(true)}
            style={[styles.plus, { marginRight }]}
          />
        </ScrollView>
      ) : (
        <View style={[styles.empty, { paddingBottom }]}>
          <Icon name="goal" size={60} color="goal" />
          <Txt size={22} line={28} weight={600} role="heading" style={styles.none}>
            No goals yet
          </Txt>
          <Txt>What are you saving for?</Txt>
          <View style={styles.first}>
            <Pill title="New goal" onPress={() => setCreating(true)} />
          </View>
        </View>
      )}
      {creating && <GoalSheet onClosed={() => setCreating(false)} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { marginHorizontal: -16 },
  content: { flexGrow: 1, paddingHorizontal: 16, gap: 12 },
  count: { textAlign: 'center' },
  plus: {
    width: PLUS,
    height: PLUS,
    borderRadius: PLUS / 2,
    marginTop: 'auto',
    alignSelf: 'flex-end',
    boxShadow: '0 4px 10px #00000026',
  },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6 },
  none: { marginTop: 10 },
  first: { marginTop: 16 },
});
