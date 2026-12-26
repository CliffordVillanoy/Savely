import { StyleSheet, useColorScheme, View } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { shortDate, today } from '../../domain/date';
import { duePassed, goalProgress, neededPer, savedOf, timeLeft, type Goal } from '../../domain/goal';
import { formatPeso } from '../../domain/money';
import { Card, Pill } from '../../ui/controls';
import { Stat } from '../../ui/stat';
import { Txt } from '../../ui/text';
import { Touch } from '../../ui/touch';
import { SETTLE, useColors } from '../../ui/theme';

type Props = { goal: Goal; onView: () => void; onAdd?: never } | { goal: Goal; onAdd: () => void; onView?: never };

/** In the list it shows the goal's name and "View"; on the goal's own screen "Price" and "Add". */
export function GoalCard({ goal, onView, onAdd }: Props) {
  const colors = useColors();
  const saved = savedOf(goal.savings);
  const { left, percent } = goalProgress(goal.price, saved);
  const { due, period } = goal;
  const now = today();
  if (!left) return <ReachedCard goal={goal} saved={saved} onView={onView} />;
  const passed = !!due && duePassed(due, now);
  return (
    <Card>
      <View style={styles.line}>
        <View style={styles.fill}>
          <Txt weight={600}>{onView ? goal.name : 'Price'}</Txt>
          <Txt size={26} line={32} weight={700} style={styles.price}>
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
        {onView && <Pill title="View" label={`View ${goal.name}`} onPress={onView} />}
        {onAdd && <Pill title="Add" label={`Add savings to ${goal.name}`} onPress={onAdd} />}
      </View>
    </Card>
  );
}

/** A reached goal has a short card. Without `onView` it is on the goal's own screen. */
function ReachedCard({ goal, saved, onView }: { goal: Goal; saved: number; onView?: () => void }) {
  const colors = useColors();
  const dark = useColorScheme() === 'dark';
  return (
    <Card style={styles.reached}>
      <View style={styles.top}>
        {onView ? (
          <Txt weight={600} style={styles.fill}>
            {goal.name}
          </Txt>
        ) : (
          <Txt size={15} line={20} color="label" style={styles.fill}>
            Saved
          </Txt>
        )}
        <View style={[styles.badge, { backgroundColor: colors.goal + (dark ? '2e' : '1a') }]}>
          <Txt size={15} line={22} weight={600} color="goal">
            Goal reached
          </Txt>
        </View>
      </View>
      <View style={styles.line}>
        <View
          accessible
          accessibilityLabel={`${formatPeso(saved)} saved of ${formatPeso(goal.price)}`}
          style={styles.of}
        >
          <Txt size={28} line={44} weight={700} numberOfLines={1} adjustsFontSizeToFit style={styles.saved}>
            {formatPeso(saved)}
          </Txt>
          <Txt weight={600} color="label">
            / {formatPeso(goal.price)}
          </Txt>
        </View>
        {onView && (
          <Touch
            role="button"
            accessibilityLabel={`View ${goal.name}`}
            onPress={onView}
            hitSlop={{ top: 5, bottom: 5 }}
            style={[styles.quiet, { backgroundColor: colors.quietButton }]}
          >
            <Txt size={15} line={20} weight={500}>
              View
            </Txt>
          </Touch>
        )}
      </View>
      {saved > goal.price && (
        <Txt size={15} line={20} color="label">
          {formatPeso(saved - goal.price)} more than your goal
        </Txt>
      )}
    </Card>
  );
}

function ProgressBar({ name, percent }: { name: string; percent: number }) {
  const colors = useColors();
  const fill = useAnimatedStyle(() => ({ width: withTiming(`${percent}%`, { duration: 400, easing: SETTLE }) }));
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
  price: { letterSpacing: -0.4 },
  reached: { gap: 8 },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  badge: { paddingVertical: 2, paddingHorizontal: 10, borderRadius: 8 },
  of: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 8 },
  saved: { letterSpacing: -0.6, maxWidth: '100%' },
  quiet: { height: 34, borderRadius: 17, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  track: { height: 16, borderRadius: 8, overflow: 'hidden', marginVertical: 14 },
  bar: { height: 16, borderRadius: 8 },
});
