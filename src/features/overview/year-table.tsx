import { StyleSheet, View } from 'react-native';
import { monthName } from '../../domain/date';
import type { yearTotals } from '../../domain/overview';
import { Amount } from '../../ui/amount';
import { Card } from '../../ui/controls';
import { Txt } from '../../ui/text';
import { useColors } from '../../ui/theme';
import { useMoney } from '../wallet/use-money';

type Props = { year: string; totals: ReturnType<typeof yearTotals> };

export function YearTable({ year, totals }: Props) {
  return (
    <>
      <Txt size={15} line={20} weight={600} role="heading">
        Whole year {year}
      </Txt>
      <Card style={styles.card}>
        <View style={styles.row}>
          <Txt size={15} weight={500} color="label" style={styles.name}>
            Month
          </Txt>
          <Txt size={15} weight={500} color="savings" style={styles.heading}>
            Savings
          </Txt>
          <Txt size={15} weight={500} color="expenses" style={styles.heading}>
            Expenses
          </Txt>
        </View>
        <Row name="Total" savings={totals.savings} expenses={totals.expenses} total />
        {totals.months.map(({ month, savings, expenses }) => (
          <Row key={month} name={monthName(month).split(' ')[0]} savings={savings} expenses={expenses} />
        ))}
      </Card>
    </>
  );
}

type RowProps = { name: string; savings: number; expenses: number; total?: boolean };

function Row({ name, savings, expenses, total }: RowProps) {
  const colors = useColors();
  const { money, spoken } = useMoney();
  const weight = total ? 700 : 400;
  const amount = { size: 17, line: 22, weight, end: true, style: styles.amount } as const;
  const say = (what: string, cents: number) => `${name}, ${what} ${spoken ?? money(cents)}`;
  return (
    <View style={[styles.row, { borderTopWidth: 1, borderColor: colors.line }]}>
      <Txt weight={weight} style={styles.name}>
        {name}
      </Txt>
      <Amount {...amount} text={money(savings)} spoken={say('savings', savings)} color={total ? 'savings' : 'ink'} />
      <Amount {...amount} text={money(expenses)} spoken={say('expenses', expenses)} color={total ? 'expenses' : 'ink'} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { paddingVertical: 5 },
  row: { flexDirection: 'row', gap: 12, paddingVertical: 11 },
  name: { width: 96 },
  heading: { flex: 1, textAlign: 'right' },
  amount: { flex: 1 },
});
