import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { shortDate, today } from '../../domain/date';
import { duePassed, goalProgress, neededPer, savedOf, timeLeft, type Goal } from '../../domain/goal';
import { formatPeso } from '../../domain/money';
import { Card, Pill } from '../../ui/controls';
import { Icon } from '../../ui/icon';
import { Stat } from '../../ui/stat';
import { Txt } from '../../ui/text';
import { SETTLE, useColors } from '../../ui/theme';

type Props = { goal: Goal; onView: () => void; onAdd?: never } | { goal: Goal; onAdd: () => void; onView?: never };

/** In the list it shows the goal's name and "View"; on the goal's own screen "Price" and "Add". */
export function GoalCard({ goal, onView, onAdd }: Props) {
  const colors = useColors();
  const saved = savedOf(goal.savings);
  const { left, percent } = goalProgress(goal.price, saved);
  const { due, period } = goal;
  const now = today();
  const passed = !!due && duePassed(due, now);
  return (
    <Card>
      <View style={styles.line}>
        <View style={styles.fill}>
          <Txt weight={600}>{onView ? goal.name : 'Price'}</Txt>
          <Txt size={15} line={20} color="label">
            {formatPeso(goal.price)}
          </Txt>
        </View>
        <Txt size={22} line={28} weight={700} color="goal">
          {percent}%
        </Txt>
      </View>
      <ProgressBar name={goal.name} percent={percent} />
      <View style={styles.pair}>
        <Stat name="Saved" text={formatPeso(saved)} color="goal" roll />
        <Stat name="Left" text={formatPeso(left)} roll />
      </View>
      <View style={[styles.rule, { backgroundColor: colors.line }]} />
      <View style={styles.line}>
        {left ? (
          <View style={styles.fill}>
            <Txt weight={600} color={passed ? 'red' : 'ink'}>
              {passed ? 'Target date passed' : due ? `By ${shortDate(due)}` : timeLeft(left, goal.planned, period, now)}
            </Txt>
            <Txt size={15} line={20} color="label">
              {passed
                ? 'Edit the goal to pick a new one'
                : `${formatPeso(due ? neededPer(left, due, period, now) : goal.planned)} per ${period}`}
            </Txt>
          </View>
        ) : (
          <View style={[styles.fill, styles.reached]}>
            <Icon name="check-circle" color="goal" />
            <Txt weight={600} color="goal">
              Goal reached
            </Txt>
          </View>
        )}
        {onView && <Pill title="View" label={`View ${goal.name}`} onPress={onView} />}
        {onAdd && !!left && <Pill title="Add" label={`Add savings to ${goal.name}`} onPress={onAdd} />}
      </View>
    </Card>
  );
}

function ProgressBar({ name, percent }: { name: string; percent: number }) {
  const colors = useColors();
  const fill = useAnimatedStyle(() => ({ width: withTiming(`${percent}%`, { duration: 600, easing: SETTLE }) }));
  return (
    <View
      accessible
      role="progressbar"
      accessibilityLabel={`${name} progress`}
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      style={[styles.track, { backgroundColor: colors.track }]}
    >
      <Animated.View style={[styles.bar, { backgroundColor: colors.savings }, fill]} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pair: { flexDirection: 'row', gap: 12 },
  rule: { height: 1, marginVertical: 10 },
  reached: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 44 },
  track: { height: 16, borderRadius: 8, overflow: 'hidden', marginVertical: 14 },
  bar: { height: 16, borderRadius: 8 },
});
