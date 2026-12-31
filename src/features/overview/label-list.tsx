import { useState } from 'react';
import { useColorScheme, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { monthName, shortDate, today } from '../../domain/date';
import type { Entry } from '../../domain/entry';
import { formatPeso } from '../../domain/money';
import { categoryOf, expenseName, labelTotals, type Category, type spending } from '../../domain/overview';
import { useWallet } from '../../state/wallet';
import { Amount } from '../../ui/amount';
import { Card } from '../../ui/controls';
import { Icon } from '../../ui/icon';
import { Txt } from '../../ui/text';
import { useColors } from '../../ui/theme';
import { Touch } from '../../ui/touch';
import { DetailSheet, styles } from './report';

const palette: Record<Category, string> = {
  Bills: '#3478f6', Installments: '#cb5686', Food: '#ef921d', Transportation: '#9568d9', Medicine: '#24998e', Uncategorized: '#8e8e93',
};
type Report = ReturnType<typeof spending>;
type Detail = { name: string; items: Entry[]; cents: number; percent: string };

function Dot({ name }: { name: Category }) {
  return <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: palette[name] }} />;
}

function Donut({ categories, total }: Report) {
  const [picked, setPicked] = useState<Category>();
  const chosen = categories.find(row => row.name === picked);
  const circumference = 2 * Math.PI * 65;
  const arcs = categories;
  return (
    <Touch role="button" accessibilityLabel={chosen ? `${chosen.name}, ${formatPeso(chosen.cents)}` : 'Expenses, ' + formatPeso(total)}
      accessibilityHint="Select an expense category" style={{ alignSelf: 'center', width: 162, height: 162, marginVertical: 12 }}
      onPress={({ nativeEvent: { locationX, locationY } }) => {
        const x = locationX - 81;
        const y = locationY - 81;
        if (Math.hypot(x, y) < 52) {
          setPicked(categories[categories.findIndex(row => row.name === picked) + 1]?.name);
          return;
        }
        const angle = (Math.atan2(x, -y) / (2 * Math.PI) + 1) % 1;
        const next = arcs.find(arc => angle < arc.end)?.name;
        setPicked(next === picked ? undefined : next);
      }}>
      <View pointerEvents="none">
        <Svg width={162} height={162}>
          {arcs.map(({ name, start, end }) => (
            <Circle key={name} cx={81} cy={81} r={65} fill="none" stroke={palette[name]}
              strokeWidth={picked === name ? 27 : 21} opacity={chosen && picked !== name ? 0.3 : 1}
              rotation={start * 360 - 90} origin="81,81"
              strokeDasharray={arcs.length === 1 ? undefined : [Math.max(0.5, (end - start) * circumference - 2), circumference]} />
          ))}
        </Svg>
        <View style={{ position: 'absolute', inset: 30, justifyContent: 'center' }}>
          <Amount text={formatPeso(chosen?.cents ?? total)} size={20} line={26} center />
          <Txt size={14} line={19} color="label" style={styles.centered} numberOfLines={1} adjustsFontSizeToFit>
            {chosen?.name ?? 'Expenses'}
          </Txt>
        </View>
      </View>
    </Touch>
  );
}

export function Breakdown({ month, report }: { month: string; report: Report }) {
  const { hidden } = useWallet();
  const colors = useColors();
  const [open, setOpen] = useState<Detail | 'labels'>();
  const top = report.categories[0];
  const title = <Txt weight={600} role="heading" style={styles.fill}>Spending breakdown</Txt>;
  if (hidden) return <Card><Txt weight={600}>Spending breakdown</Txt><Txt color="label">Amounts hidden</Txt></Card>;
  if (!top) return null;
  return (
    <Card>
      <View style={styles.line}>
        {title}
        <Touch role="button" style={styles.link} onPress={() => setOpen('labels')}>
          <Txt size={15} weight={600}>See all</Txt>
        </Touch>
      </View>
      <Donut {...report} />
      {report.categories.map(row => (
        <Touch key={row.name} role="button" onPress={() => setOpen(row)}
          accessibilityLabel={`${row.name}, ${row.percent}, ${formatPeso(row.cents)}`}
          style={[styles.row, { borderColor: colors.line }]}>
          <Dot name={row.name} />
          <Txt style={styles.fill} numberOfLines={1} adjustsFontSizeToFit>{row.name}</Txt>
          <Txt size={14} color="label">{row.percent}</Txt>
          <Txt weight={600} size={16} style={{ maxWidth: '42%' }} numberOfLines={1} adjustsFontSizeToFit>{formatPeso(row.cents)}</Txt>
          <Icon name="chevron-right" color="label" size={13} />
        </Touch>
      ))}
      <SpendingNote {...top} />
      {open && (
        <DetailSheet title={open === 'labels' ? 'Expenses by label' : open.name} onBack={open === 'labels' ? undefined : () => setOpen('labels')} onClosed={() => setOpen(undefined)}>
          <Card>
            <Txt color="label" size={15}>{monthName(month)}</Txt>
            <Amount text={formatPeso(open === 'labels' ? report.total : open.cents)} />
            {open !== 'labels' && <Txt color="label" size={15}>{open.percent} of monthly expenses</Txt>}
          </Card>
          <Card style={{ paddingVertical: 4 }}>
            {open === 'labels' ? <Labels month={month} entries={report.expenses} onPick={setOpen} /> :
              open.items.map(entry => (
                <View key={entry.id} style={[styles.row, { borderColor: colors.line, paddingVertical: 8 }]}>
                  <View style={styles.fill}>
                    <Txt>{expenseName(entry.label)}</Txt>
                    <Txt size={15} color="label">
                      {entry.billId && entry.date > today() ? 'Due ' : ''}{shortDate(entry.date).split(',')[0]}
                    </Txt>
                  </View>
                  <Txt color="expenses" weight={600}>−{formatPeso(entry.cents)}</Txt>
                </View>
              ))}
          </Card>
        </DetailSheet>
      )}
    </Card>
  );
}

export function SpendingNote({ name, percent, savings = false }: { name: string; percent: string; savings?: boolean }) {
  const dark = useColorScheme() === 'dark';
  const color = dark ? '#FFF4D6' : '#372A0E';
  const label = !savings && name === 'Uncategorized' ? 'Uncategorized expenses' : name;
  const verb = name === 'Bills' || name === 'Installments' || name === 'Uncategorized' ? 'make' : 'makes';
  return (
    <View style={[styles.line, { backgroundColor: dark ? '#483B21' : '#FFF3CC', marginTop: 12, padding: 12, borderRadius: 12 }]}>
      <Svg width={18} height={18} viewBox="0 0 24 24" accessible={false}>
        <Path d="M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9ZM9 20h6m-5 3h4"
          stroke={dark ? '#FFCF55' : '#865900'} strokeWidth={1.8} strokeLinecap="round" fill="none" />
      </Svg>
      <Txt size={14} line={20} style={{ color, flex: 1 }}>
        <Txt size={14} weight={600} style={{ color }}>{label}</Txt> {savings ? name === 'Other savings' ? 'account for' : 'accounts for' : verb + ' up'}{' '}
        <Txt size={14} weight={600} style={{ color }}>{percent}</Txt> of your {savings ? 'savings' : 'spending'}.
      </Txt>
    </View>
  );
}

function Labels({ entries, month, onPick }: { entries: Entry[]; month: string; onPick: (detail: Detail) => void }) {
  const colors = useColors();
  const grouped = new Map<string, Entry[]>();
  for (const entry of entries) {
    const key = expenseName(entry.label).toLowerCase();
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key)!.push(entry);
  }
  return labelTotals(entries, month, Infinity).map(({ label, cents, percent }, i) => {
    const items = grouped.get(label.toLowerCase())!;
    return (
      <Touch key={label + i} role="button" style={[styles.row, { borderColor: colors.line }]}
        onPress={() => onPick({ name: label, cents, percent, items })}>
        <Dot name={categoryOf(items[0])} />
        <Txt style={styles.fill}>{label}</Txt>
        <Txt weight={600}>{formatPeso(cents)}</Txt>
      </Touch>
    );
  });
}
