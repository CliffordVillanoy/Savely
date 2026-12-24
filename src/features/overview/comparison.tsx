import { StyleSheet, View } from 'react-native';
import { monthName } from '../../domain/date';
import { formatPeso } from '../../domain/money';
import type { compareMonths } from '../../domain/overview';
import { Card } from '../../ui/controls';
import { Icon } from '../../ui/icon';
import { Txt } from '../../ui/text';
import { useColors } from '../../ui/theme';
import { useMoney } from '../wallet/use-money';

type Props = { name: string; compared: NonNullable<ReturnType<typeof compareMonths>> };

const change = (cents: number) => `${formatPeso(Math.abs(cents))} ${cents > 0 ? 'more' : 'less'}`;

/** The month's expenses next to those of the month before. */
export function Comparison({ name, compared: { before, days, now, was, labels } }: Props) {
  const colors = useColors();
  const { money, hidden, spoken } = useMoney();
  const [wasName] = monthName(before).split(' ');
  const bars = [
    { month: name, cents: now, color: colors.expenses },
    { month: wasName, cents: was, color: colors.disabledIcon },
  ];

  return (
    <>
      <Txt size={15} line={20} weight={600} role="heading">
        Compared with {wasName}
      </Txt>
      <Card>
        <Txt size={22} line={28} weight={700} style={styles.big}>
          {hidden ? 'Amounts hidden' : now === was ? 'Spent the same' : `${change(now - was)} spent`}
        </Txt>
        <Txt size={15} line={20} color="label">
          {days ? `Days 1–${days} of both months` : 'Whole months'}
        </Txt>
        {/* Three columns, so both bars start and end at the same place. */}
        <View style={styles.bars}>
          <View style={styles.column}>
            {bars.map(({ month, cents }) => (
              <Txt key={month} size={15} line={20} accessibilityLabel={`${month}, ${spoken ?? money(cents)}`}>
                {month}
              </Txt>
            ))}
          </View>
          <View style={[styles.column, styles.fill]}>
            {bars.map(({ month, cents, color }) => (
              <View key={month} style={[styles.track, { backgroundColor: colors.track }]}>
                {!hidden && (
                  <View style={[styles.bar, { backgroundColor: color, width: `${(cents / Math.max(now, was)) * 100}%` }]} />
                )}
              </View>
            ))}
          </View>
          <View style={styles.column} importantForAccessibility="no-hide-descendants">
            {bars.map(({ month, cents }) => (
              <Txt key={month} size={15} line={20} style={styles.amount}>
                {money(cents)}
              </Txt>
            ))}
          </View>
        </View>
        {!hidden &&
          labels.map(({ label, cents }, i) => {
            const color = cents > 0 ? 'red' : 'goal';
            return (
              <View
                key={label}
                accessible
                accessibilityLabel={`${label}, ${change(cents)}`}
                style={[styles.row, { borderColor: colors.line }, i === labels.length - 1 && styles.last]}
              >
                <Txt style={styles.fill}>{label}</Txt>
                <Icon name={cents > 0 ? 'arrow-upward' : 'arrow-downward'} size={18} color={color} />
                <Txt color={color}>{change(cents)}</Txt>
              </View>
            );
          })}
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  big: { letterSpacing: -0.4 },
  bars: { flexDirection: 'row', gap: 12, marginTop: 14, marginBottom: 12 },
  column: { gap: 8 },
  fill: { flex: 1 },
  track: { height: 12, borderRadius: 6, marginVertical: 4, overflow: 'hidden' },
  bar: { height: 12, borderRadius: 6 },
  amount: { textAlign: 'right' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 11, borderTopWidth: 1 },
  last: { paddingBottom: 0 },
});
