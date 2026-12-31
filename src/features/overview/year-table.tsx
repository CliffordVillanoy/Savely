import { useState } from 'react';
import { View } from 'react-native';
import { monthName } from '../../domain/date';
import type { annualReport, Metric } from '../../domain/overview';
import { Amount } from '../../ui/amount';
import { Card } from '../../ui/controls';
import { Txt } from '../../ui/text';
import { useColors } from '../../ui/theme';
import { Touch } from '../../ui/touch';
import { useMoney } from '../wallet/use-money';
import { DetailSheet, styles } from './report';

type Props = { report: ReturnType<typeof annualReport>; onPick: (index: number) => void };

export function YearTable({ report, onPick }: Props) {
  const colors = useColors();
  const { hidden, money, spoken } = useMoney();
  const [all, setAll] = useState(false);
  const choose = (month: string) => {
    setAll(false);
    onPick(Number(month.slice(5)) - 1);
  };
  const highlight = (key: Metric) => {
    const saved = key === 'savings';
    const row = saved ? report.saved : report.spent;
    if (!row[key]) return null;
    return (
      <Touch role="button" style={styles.fill} onPress={() => choose(row.month)}>
        <Card>
          <Txt color="label" size={15}>{saved ? 'Most saved' : 'Most spent'}</Txt>
          <Amount text={money(row[key])} color={saved ? 'goal' : 'expenses'} />
          <Txt size={15} color="label">{monthName(row.month).split(' ')[0]}</Txt>
        </Card>
      </Touch>
    );
  };
  const table = (count: number) => (
    <Card style={{ paddingVertical: 4 }}>
      <View style={[styles.line, { height: 40 }]}>
        <Txt size={15} color="label" style={{ width: 56 }}>Month</Txt>
        <Txt size={15} color="label" style={{ flex: 1, textAlign: 'right' }}>Savings</Txt>
        <Txt size={15} color="label" style={{ flex: 1, textAlign: 'right' }}>Expenses</Txt>
      </View>
      {report.months.slice(0, count).map(({ month, savings, expenses }) => (
        <Touch key={month} role="button" disabled={hidden} onPress={() => choose(month)}
          accessibilityLabel={hidden ? monthName(month) + ', amounts hidden' :
            `${monthName(month)}, savings ${money(savings)}, expenses ${money(expenses)}`}
          style={[styles.row, { borderColor: colors.line }]}>
          <Txt style={{ width: 56 }}>{monthName(month).slice(0, 3)}</Txt>
          <Amount end size={16} weight={400} style={styles.fill} color="goal" text={money(savings)} spoken={spoken} />
          <Amount end size={16} weight={400} style={styles.fill} color="expenses" text={money(expenses)} spoken={spoken} />
        </Touch>
      ))}
    </Card>
  );
  return (
    <>
      {!hidden && <View style={styles.split}>{highlight('savings')}{highlight('expenses')}</View>}
      <View style={[styles.line, { marginHorizontal: 12, marginTop: 6 }]}>
        <Txt weight={600} role="heading" style={styles.fill}>Monthly breakdown</Txt>
        {!hidden && report.months.length > 3 && (
          <Touch role="button" onPress={() => setAll(true)} style={styles.link}>
            <Txt size={15} weight={600}>See all</Txt>
          </Touch>
        )}
      </View>
      {table(3)}
      {all && !hidden && <DetailSheet title="All months" onClosed={() => setAll(false)}>{table(12)}</DetailSheet>}
    </>
  );
}
