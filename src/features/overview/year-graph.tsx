import { View } from 'react-native';
import Svg, { Circle, Line, Polyline, Rect } from 'react-native-svg';
import { MONTH_NAMES } from '../../domain/date';
import { formatPeso } from '../../domain/money';
import { graphStep, shortPeso, type Metric, type Sums } from '../../domain/overview';
import { Txt } from '../../ui/text';
import { useColors } from '../../ui/theme';
import { Touch } from '../../ui/touch';

type Props = { series: Sums[]; filter: Metric | null; picked: number; onPick: (index: number) => void };

export function YearGraph({ series, filter, picked, onPick }: Props) {
  const colors = useColors();
  const step = graphStep(Math.max(...series.flatMap(row => [row.savings, row.expenses])));
  const x = (index: number) => 12 + index * 24;
  const y = (value: number) => 130 - value * 62 / step;
  return (
    <View style={{ height: 160, marginTop: 12, marginRight: 45 }}>
      <Svg width="100%" height={136} viewBox="0 0 288 136" preserveAspectRatio="none" pointerEvents="none">
        {[0, 1, 2].map(n => <Line key={n} x2={288} y1={y(step * n)} y2={y(step * n)} stroke={colors.line} />)}
        {picked >= 0 && <Line x1={x(picked)} x2={x(picked)} y2={130} stroke={colors.label} strokeDasharray="3 3" />}
        {(['savings', 'expenses'] as const).map(key => {
          if (filter && filter !== key) return null;
          const color = key === 'savings' ? colors.savings : colors.expensesFill;
          return [
            <Polyline key={key} points={series.map((row, i) => x(i) + ',' + y(row[key])).join(' ')}
              stroke={color} strokeWidth={2.6} strokeLinejoin="round" fill="none" />,
            ...series.map((row, i) => {
              const r = picked === i ? 5 : 3;
              return key === 'savings'
                ? <Rect key={i} x={x(i) - r} y={y(row[key]) - r} width={2*r} height={2*r} fill={color} rx={1} />
                : <Circle key={i} cx={x(i)} cy={y(row[key])} r={r} fill={color} />;
            }),
          ];
        })}
      </Svg>
      {[0, 1, 2].map(n => (
        <Txt key={n} size={11} line={14} color="label" numberOfLines={1} adjustsFontSizeToFit
          style={{ position: 'absolute', top: y(step*n)-7, right: -48, width: 44 }}>{shortPeso(step*n)}</Txt>
      ))}
      <View style={{ flexDirection: 'row', position: 'absolute', inset: 0 }}>
        {series.map((row, i) => (
          <Touch key={i} role="button" aria-selected={picked === i} onPress={() => onPick(i)}
            accessibilityLabel={`${MONTH_NAMES[i]}, savings ${formatPeso(row.savings)}, expenses ${formatPeso(row.expenses)}`}
            style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}>
            <Txt size={12} color={picked === i ? 'ink' : 'label'} weight={picked === i ? 700 : 400}>{MONTH_NAMES[i][0]}</Txt>
          </Touch>
        ))}
      </View>
    </View>
  );
}
