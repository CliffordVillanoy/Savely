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
import { GoalTile } from './goal-icon';

type Props = {
  goal: Goal;
  hidden?: boolean;
  onView?: () => void;
  onAdd: () => void;
  onReschedule: () => void;
};

export function GoalCard({ goal, hidden, onView, onAdd, onReschedule }: Props) {
  const colors = useColors();
  const dark = useColorScheme() === 'dark';
  const saved = savedOf(goal.savings);
  const { left, percent } = goalProgress(goal.price, saved);
  const { due, period, name } = goal;
  const now = today();
  const passed = !!due && duePassed(due, now);
  const money = (amount: number) => hidden ? '₱••••' : formatPeso(amount);
  const plan = due ? neededPer(left, due, period, now) : goal.planned;
  const when = due ? shortDate(due) : timeLeft(left, goal.planned, period, now);
  const savedText = money(saved);
  const leftText = money(left);
  const fitText = savedText.length >= leftText.length ? savedText : leftText;
  const summary = hidden ? 'Amounts hidden' : `${money(saved)} saved of ${money(goal.price)}`;
  const status = left ? (hidden ? `${percent}%` : `${percent}%, ${leftText} left`) : 'Goal reached';

  return (
    <Card>
      {onView && (
        <Touch role="button" accessibilityLabel={`View ${name}, ${summary}, ${status}`}
          onPress={onView} style={StyleSheet.absoluteFill} />
      )}
      <View pointerEvents="none" aria-hidden={!!onView}>
        <View style={styles.line}>
          <GoalTile icon={goal.icon} />
          <View style={styles.fill}>
            <Txt weight={600}>{onView ? name : left ? 'Target amount' : 'Saved'}</Txt>
            {!!left && <Txt size={15} line={20} color="label">{onView ? 'Target ' : ''}{money(goal.price)}</Txt>}
          </View>
          {left ? (
            <Txt weight={600} color="goal">{percent}%</Txt>
          ) : (
            <View style={[styles.badge, { backgroundColor: colors.goal + (dark ? '2e' : '1a') }]}>
              <Txt size={15} line={22} weight={600} color="goal">Goal reached</Txt>
            </View>
          )}
        </View>
        {!left && (
          <View style={[styles.line, { marginTop: 14 }]}>
            <View accessible accessibilityLabel={summary} style={styles.of}>
              <Txt size={26} line={32} weight={700} numberOfLines={1} adjustsFontSizeToFit style={styles.saved}>
                {money(saved)}
              </Txt>
              <Txt weight={600} color="label" numberOfLines={1} adjustsFontSizeToFit style={styles.saved}>
                / {money(goal.price)}
              </Txt>
            </View>
            {onView && (
              <View style={[styles.quiet, { backgroundColor: colors.quietButton }]}>
                <Txt size={15} line={20} weight={500}>View</Txt>
              </View>
            )}
          </View>
        )}
        {left ? (
          <>
            <ProgressBar name={name} percent={percent} />
            <View style={styles.line}>
              <Stat name="Saved" text={savedText} fitText={fitText} size={23} line={29} color="goal" roll={!hidden} />
              <View style={{ width: 1, alignSelf: 'stretch', backgroundColor: colors.line }} />
              <Stat name="Left" text={leftText} fitText={fitText} size={23} line={29} roll={!hidden} />
            </View>
            <View style={{ height: 1, marginVertical: 12, backgroundColor: colors.line }} />
          </>
        ) : saved > goal.price && !hidden && (
          <Txt size={15} line={20} color="label">{money(saved - goal.price)} more than your goal</Txt>
        )}
      </View>
      {!!left && (
        <View pointerEvents="box-none" style={styles.line}>
          <View pointerEvents="none" style={styles.fill}>
            <Txt weight={600} color={passed ? 'red' : 'ink'}>
              {passed ? 'Target date passed' : `${money(plan)} per ${period}`}
            </Txt>
            <Txt size={15} line={20} color="label">{due && !passed ? 'By ' : ''}{when}</Txt>
          </View>
          {passed && <Pill title="Reschedule" padding={14} onPress={onReschedule} />}
          {!passed && <Pill title="+ Add" padding={17} label={`Add savings to ${name}`} onPress={onAdd} />}
        </View>
      )}
      {!!left && passed && (
        <Touch role="button" accessibilityLabel={`Add savings to ${name}`} onPress={onAdd}
          style={{ alignSelf: 'flex-end', paddingHorizontal: 14, paddingVertical: 11 }}>
          <Txt weight={600}>+ Add</Txt>
        </Touch>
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
  badge: { paddingVertical: 2, paddingHorizontal: 10, borderRadius: 8 },
  of: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 8 },
  saved: { letterSpacing: -0.6, maxWidth: '100%' },
  quiet: { height: 34, borderRadius: 17, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  track: { height: 12, borderRadius: 8, overflow: 'hidden', marginVertical: 10 },
  bar: { height: 12, borderRadius: 8 },
});
