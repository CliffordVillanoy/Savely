import { useState } from 'react';
import { View } from 'react-native';
import { lastDay, monthName } from '../../domain/date';
import { formatPeso } from '../../domain/money';
import type { compareMonths } from '../../domain/overview';
import { Card } from '../../ui/controls';
import { Icon } from '../../ui/icon';
import { Txt } from '../../ui/text';
import { useColors } from '../../ui/theme';
import { Touch } from '../../ui/touch';
import { useMoney } from '../wallet/use-money';
import { DetailSheet, styles } from './report';

type Props = { name: string; compared: NonNullable<ReturnType<typeof compareMonths>>; due: number };

function change(cents: number) {
  const amount = formatPeso(Math.abs(cents));
  return cents > 0 ? `↑ ${amount} more` : `↓ ${amount} less`;
}

export function Comparison({ name, compared: { before, days, now, was, labels }, due }: Props) {
  const colors = useColors();
  const { hidden } = useMoney();
  const [open, setOpen] = useState(false);
  const previous = monthName(before).split(' ')[0];
  if (hidden) return (
    <Card>
      <Txt size={15} color="label">Compared with {previous}</Txt>
      <Txt weight={600}>Amounts hidden</Txt>
    </Card>
  );

  const period = (month: string, end?: number) => end ? `${month.slice(0, 3)} 1–${end}` : month;
  const current = period(name, days);
  const prior = period(previous, days && Math.min(days, lastDay(before)));
  const summary = (
    <Txt weight={700} size={23} line={30} color={now === was ? 'ink' : now > was ? 'expenses' : 'goal'}>
      {now === was ? 'Spent the same' : change(now - was) + ' spent'}
    </Txt>
  );
  const bars = [
    { label: current, cents: now, color: colors.expensesFill },
    { label: prior, cents: was, color: colors.label },
  ];
  return (
    <>
      <Touch role="button" onPress={() => setOpen(true)}>
        <Card>
          <View style={styles.line}>
            <Txt size={15} color="label" style={styles.fill}>Compared with {previous}</Txt>
            <Icon name="chevron-right" size={16} color="label" />
          </View>
          {summary}
          <Txt size={15} color="label">{current} vs {prior}</Txt>
        </Card>
      </Touch>
      {open && (
        <DetailSheet title="Spending comparison" onClosed={() => setOpen(false)}>
          <Card style={styles.stack}>
            {summary}
            <Txt size={15} color="label">{days ? current + ' vs ' + prior : 'Whole months'}</Txt>
            {bars.map(({ label, cents, color }) => (
              <View key={label}>
                <View style={styles.line}>
                  <Txt style={styles.fill}>{label}</Txt>
                  <Txt weight={600}>{formatPeso(cents)}</Txt>
                </View>
                <View style={{ marginTop: 6, height: 12, borderRadius: 6, backgroundColor: color,
                  width: `${100 * cents / Math.max(now, was)}%` }} />
              </View>
            ))}
            {!!days && !!due && (
              <Txt size={15} color="label">The monthly total also includes {formatPeso(due)} in bills due later this month.</Txt>
            )}
          </Card>
          {labels.length > 0 && (
            <>
              <Txt weight={600} role="heading">What changed</Txt>
              <Card style={{ paddingVertical: 4 }}>
                {labels.map(({ label, cents }, i) => (
                  <View key={label + i} accessible accessibilityLabel={label + ', ' + change(cents)}
                    style={[styles.row, { borderColor: colors.line }, !i && { borderTopWidth: 0 }]}>
                    <Txt style={styles.fill}>{label}</Txt>
                    <Txt color={cents > 0 ? 'expenses' : 'goal'} weight={600}>{change(cents)}</Txt>
                  </View>
                ))}
              </Card>
            </>
          )}
        </DetailSheet>
      )}
    </>
  );
}
