import { View } from 'react-native';
import { addMonths, FIRST_MONTH, fromIsoDate, fullDate, LAST_MONTH, lastDay, monthName, today } from '../../domain/date';
import type { Due } from '../../domain/dues';
import { Card, IconButton } from '../../ui/controls';
import { Txt } from '../../ui/text';
import { useColors } from '../../ui/theme';
import { Touch } from '../../ui/touch';

export const status = (item: Due) => item.paid ? 'Paid' : item.date < today() ? 'Overdue' : item.date === today() ? 'Due today' : 'Upcoming';

type Props = { earliest?: string; latest?: string; picker?: boolean; month: string; change: (month: string) => void; items: Due[]; selected: string; pick: (date: string) => void };

export function Calendar({ earliest, latest, picker, month, change, items, selected, pick }: Props) {
  const colors = useColors();
  const first = fromIsoDate(month + '-01').getDay();
  const now = today();
  const palette = { Paid: colors.savings, Overdue: colors.expenses, 'Due today': '#E5A220', Upcoming: '#E5A220' };
  return <Card style={{ padding: 10 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
      <IconButton icon="chevron-left" label="Previous month" disabled={month <= (earliest?.slice(0,7) ?? FIRST_MONTH)} onPress={() => change(addMonths(month,-1))} />
      <Txt allowFontScaling numberOfLines={1} adjustsFontSizeToFit weight={600} accessibilityLiveRegion="polite" style={{ flexShrink: 1, textAlign: 'center' }}>{monthName(month)}</Txt>
      <IconButton icon="chevron-right" label="Next month" disabled={month >= (latest?.slice(0,7) ?? LAST_MONTH)} onPress={() => change(addMonths(month,1))} />
    </View>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(day =>
        <Txt key={day} size={12} color="label" style={{ width: '14.28%', textAlign: 'center' }}>{day}</Txt>)}
      {Array.from({ length: first + lastDay(month) }, (_, i) => {
        const day = i - first + 1;
        if (day <= 0) return <View key={i} style={{ width: '14.28%' }} />;
        const date = month + '-' + String(day).padStart(2, '0');
        const dues = items.filter(item => item.date === date);
        const disabled = !!((earliest && date < earliest) || (latest && date > latest));
        const active = date === selected;
        const states = [...new Set(dues.map(status))];
        return <Touch key={i} role="button" disabled={disabled} aria-selected={active} onPress={() => pick(active && !picker ? '' : date)}
          accessibilityLabel={picker && !dues.length ? fullDate(date) : [fullDate(date), dues.length === 1 ? '1 payment' : dues.length + ' payments', ...states].join(', ')}
          style={{ opacity: disabled ? 0.35 : 1, width: '14.28%', height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center',
            backgroundColor: active ? colors.ink : 'transparent', borderColor: colors.ink, borderWidth: date === now ? 1 : 0 }}>
            <Txt size={15} color={active ? 'onInk' : 'ink'}>{day}</Txt>
          </View>
          <View style={{ flexDirection: 'row', gap: 2, height: 5 }}>
            {states.map(state => <View key={state} style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: palette[state] }} />)}
          </View>
        </Touch>;
      })}
    </View>
  </Card>;
}
