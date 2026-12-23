import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { graphStep, shortPeso, weekRange, type Week } from '../../domain/overview';
import { Txt } from '../../ui/text';
import { SETTLE, useColors } from '../../ui/theme';
import { Touch } from '../../ui/touch';
import { useMoney } from '../wallet/use-money';

const PLOT = 160;
const DATES = 24;

type Props = { name: string; weeks: Week[]; picked: number; onPick: (week: number) => void };

/** Two bars per week, savings and expenses, against lines at zero, half and top. */
export function WeekGraph({ name, weeks, picked, onPick }: Props) {
  const colors = useColors();
  const { money, hidden } = useMoney();
  const step = graphStep(Math.max(...weeks.flatMap((week) => [week.savings, week.expenses])));
  // Even a small amount shows as a sliver. Hidden amounts show no bars at all.
  const height = (cents: number) => (hidden || !cents ? 0 : Math.max(3, (cents / step / 2) * PLOT));

  return (
    <View role="group" accessibilityLabel="Savings and expenses by week" style={styles.graph}>
      {[2, 1, 0].map((line) => {
        if (hidden && line === 1) return null; // makes room for the text
        return (
          <View key={line} pointerEvents="none" style={[styles.line, { top: PLOT - (line * PLOT) / 2 }]}>
            <View style={[styles.rule, { backgroundColor: colors.line }]} />
            {line > 0 && !hidden && (
              <Txt size={11} line={14} color="label" style={styles.amount} accessible={false}>
                {shortPeso(step * line)}
              </Txt>
            )}
          </View>
        );
      })}
      {weeks.map((week, i) => {
        const faded = picked >= 0 && picked !== i;
        const amounts = hidden
          ? ', amounts hidden'
          : `: savings ${money(week.savings)}, expenses ${money(week.expenses)}`;
        return (
          <Touch
            key={week.from}
            role="button"
            aria-selected={picked === i}
            accessibilityLabel={`${name} ${weekRange(week)}${amounts}`}
            onPress={() => onPick(i)}
            style={[styles.week, picked === i && { backgroundColor: colors.tabPicked }]}
          >
            <View style={styles.bars}>
              <Bar height={height(week.savings)} color={colors.savings} faded={faded} />
              <Bar height={height(week.expenses)} color={colors.expenses} faded={faded} />
            </View>
            <Txt size={12} line={DATES} weight={picked === i ? 600 : 400} color={picked === i ? 'ink' : 'label'}>
              {weekRange(week)}
            </Txt>
          </Touch>
        );
      })}
      {hidden && (
        <Txt size={15} line={24} color="label" style={styles.hidden}>
          Amounts hidden
        </Txt>
      )}
    </View>
  );
}

function Bar({ height, color, faded }: { height: number; color: string; faded: boolean }) {
  const grow = useAnimatedStyle(() => ({
    height: withTiming(height, { duration: 500, easing: SETTLE }),
    opacity: withTiming(faded ? 0.35 : 1, { duration: 200 }),
  }));
  return <Animated.View style={[styles.bar, { backgroundColor: color }, grow]} />;
}

const styles = StyleSheet.create({
  // The space at the right is for the amounts beside the lines.
  graph: { flexDirection: 'row', height: PLOT + DATES, marginTop: 18, paddingRight: 34 },
  line: { position: 'absolute', left: 0, right: 0, height: 1, flexDirection: 'row', alignItems: 'center' },
  rule: { flex: 1, height: 1 },
  amount: { marginLeft: 4, marginVertical: -7 },
  week: { flex: 1, borderRadius: 8, alignItems: 'center' },
  bars: { height: PLOT, flexDirection: 'row', alignItems: 'flex-end', gap: 2 },
  bar: { width: 18, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  hidden: { position: 'absolute', left: 0, right: 0, top: 68, textAlign: 'center', pointerEvents: 'none' },
});
