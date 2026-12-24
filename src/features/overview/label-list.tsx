import { StyleSheet, View } from 'react-native';
import type { labelTotals } from '../../domain/overview';
import { Card } from '../../ui/controls';
import { Txt } from '../../ui/text';
import { useColors } from '../../ui/theme';
import { useMoney } from '../wallet/use-money';

/** Where the month's money went. The full gray bar is all expenses of the month. */
export function LabelList({ labels }: { labels: ReturnType<typeof labelTotals> }) {
  const colors = useColors();
  const { money, hidden, spoken } = useMoney();
  return (
    <>
      <Txt size={15} line={20} weight={600} role="heading">
        Expenses by label
      </Txt>
      <Card style={styles.card}>
        {labels.map(({ label, cents, share, percent }, i) => (
          <View
            key={label}
            accessible
            accessibilityLabel={hidden ? `${label}, ${spoken}` : `${label}, ${percent}, ${money(cents)}`}
            style={[styles.row, i > 0 && { borderTopWidth: 1, borderColor: colors.line }]}
          >
            <View style={styles.line}>
              <Txt style={styles.name}>{label}</Txt>
              {!hidden && (
                <Txt size={15} line={20} color="label" style={styles.percent}>
                  {percent}
                </Txt>
              )}
              <Txt style={styles.amount}>{money(cents)}</Txt>
            </View>
            {!hidden && (
              <View style={[styles.bar, { backgroundColor: colors.track }]}>
                <View style={[styles.filled, { backgroundColor: colors.expenses, width: `${share}%` }]} />
              </View>
            )}
          </View>
        ))}
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  card: { paddingVertical: 5 },
  row: { paddingVertical: 11 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { flex: 1 },
  percent: { width: 44, textAlign: 'right' },
  amount: { minWidth: 72, textAlign: 'right' },
  bar: { height: 8, borderRadius: 4, marginTop: 8, marginBottom: 2, overflow: 'hidden' },
  filled: { height: 8, borderRadius: 4 },
});
