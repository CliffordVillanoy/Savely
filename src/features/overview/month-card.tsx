import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { Week } from '../../domain/overview';
import { weekRange } from '../../domain/overview';
import { Card } from '../../ui/controls';
import { Stat } from '../../ui/stat';
import { Txt } from '../../ui/text';
import { EyeButton } from '../wallet/eye-button';
import { useMoney } from '../wallet/use-money';
import { WeekGraph } from './week-graph';

type Props = { month: string; name: string; weeks: Week[] };

/** The month's savings and expenses, or those of the week tapped in the graph. */
export function MonthCard({ month, name, weeks }: Props) {
  const { money, spoken } = useMoney();
  const [picked, setPicked] = useState(-1);
  // Changing the month clears the choice, also when the user comes back to this month.
  const [shownMonth, setShownMonth] = useState(month);
  if (shownMonth !== month) {
    setShownMonth(month);
    setPicked(-1);
  }

  const chosen = picked < 0 ? weeks : [weeks[picked]];
  const sum = (key: 'savings' | 'expenses') => money(chosen.reduce((total, week) => total + week[key], 0));

  return (
    <Card>
      <View style={styles.label}>
        <Txt size={15} line={20} color="label" accessibilityLiveRegion="polite">
          {picked < 0 ? 'Whole month' : `${name} ${weekRange(weeks[picked])}`}
        </Txt>
        <EyeButton />
      </View>
      <View style={styles.pair}>
        <Stat name="Savings" nameColor="savings" color="savings" text={sum('savings')} spoken={spoken} />
        <Stat name="Expenses" nameColor="expenses" color="expenses" text={sum('expenses')} spoken={spoken} />
      </View>
      <WeekGraph
        name={name}
        weeks={weeks}
        picked={picked}
        onPick={(week) => setPicked(week === picked ? -1 : week)}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  label: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 20 },
  pair: { flexDirection: 'row', gap: 12, marginTop: 10 },
});
