import { useState } from 'react';
import { View } from 'react-native';
import { monthName } from '../../domain/date';
import { weekRange, type Metric, type Sums, type Week } from '../../domain/overview';
import { Amount } from '../../ui/amount';
import { Card } from '../../ui/controls';
import { Txt } from '../../ui/text';
import { Touch } from '../../ui/touch';
import { EyeButton } from '../wallet/eye-button';
import { useMoney } from '../wallet/use-money';
import { Observation, styles } from './report';
import { WeekGraph } from './week-graph';
import { YearGraph } from './year-graph';

type Props = {
  month: string;
  weeks: Week[];
  series?: (Sums & { month: string })[];
  picked: number;
  onPick: (index: number) => void;
  note?: string;
};

export function Activity({ month, weeks, series, picked, onPick, note }: Props) {
  const { money, spoken, hidden } = useMoney();
  const [filter, setFilter] = useState<Metric | null>(null);
  const rows: Sums[] = series ?? weeks;
  const name = monthName(month).split(' ')[0];
  const title = picked < 0 ? (series ? 'Whole year' : 'Whole month')
    : series ? monthName(series[picked].month) : `${name} ${weekRange(weeks[picked])}`;
  const graph = { picked, filter, onPick: (i: number) => onPick(i === picked ? -1 : i) };

  return (
    <Card>
      <View style={styles.line}>
        <Txt weight={600} accessibilityLiveRegion="polite">{title}</Txt>
        <EyeButton />
      </View>
      <View style={[styles.split, { marginTop: 10 }]}>
        {(['savings', 'expenses'] as const).map(key => {
          const value = picked < 0 ? rows.reduce((sum, row) => sum + row[key], 0) : rows[picked][key];
          const label = key === 'savings' ? 'Savings' : 'Expenses';
          const color = key === 'savings' ? 'goal' : 'expenses';
          return (
            <Touch key={key} role="button" disabled={hidden} aria-selected={filter === key}
              accessibilityLabel={`${label}, ${spoken ?? money(value)}`}
              style={{ flex: 1, opacity: filter && filter !== key ? 0.35 : 1 }}
              onPress={() => setFilter(filter === key ? null : key)}>
              <Txt size={15} line={20} color={color}>{label}</Txt>
              <Amount size={24} line={30} color={color} text={money(value)} spoken={spoken} />
            </Touch>
          );
        })}
      </View>
      {hidden ? (
        <Txt color="label" style={[styles.centered, { paddingVertical: 45 }]}>Amounts hidden</Txt>
      ) : series ? (
        <>
          <YearGraph series={series} {...graph} />
          {note && <Observation>{note}</Observation>}
        </>
      ) : (
        <>
          <WeekGraph name={name} weeks={weeks} {...graph} />
          {(picked >= 0 || note) && (
            <Txt size={14} line={20} color="label" style={{ marginTop: 8 }}>
              {picked >= 0 ? 'Tap the selected week to see the full month.' : note}
            </Txt>
          )}
        </>
      )}
    </Card>
  );
}
