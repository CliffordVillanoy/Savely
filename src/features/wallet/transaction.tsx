import { View } from 'react-native';
import { shortDate } from '../../domain/date';
import type { Entry } from '../../domain/entry';
import { linkedDue, paymentDates } from '../../domain/payments';
import { partDates } from '../../domain/allocation';
import { useWallet } from '../../state/wallet';
import { Icon } from '../../ui/icon';
import { Txt } from '../../ui/text';
import { useColors } from '../../ui/theme';
import { Touch } from '../../ui/touch';
import { useMoney } from './use-money';

function picture({icon,label,billId}:Entry) {
  if (/\b(electricity|electric|power|meralco)\b/i.test(label)) return 'electricity';
  if (/\b(internet|wifi|wi-fi|broadband)\b/i.test(label)) return 'internet';
  if (/\b(devices?|laptop|phone|tablet)\b/i.test(label)) return 'devices';
  if (icon === 'Medicine') return 'medicine';
  return icon ?? (billId ? 'Bills' : 'receipt');
}

export function Separator() {
  return <View style={{height:1,backgroundColor:useColors().line,opacity:0.55}} />;
}

export function Transaction({ entry, edit, pill=false }: {entry:Entry; edit?:()=>void; pill?:boolean}) {
  const colors = useColors();
  const { day,goals,plans } = useWallet();
  const { fixed,hidden,spoken } = useMoney();
  const expense = entry.type === 'expense';
  const label = goals.find(g => g.id === entry.goalId)?.name ?? entry.label;
  const date = entry.date === day ? 'Today' : shortDate(entry.date).split(',')[0];
  const due = expense && linkedDue(plans,entry.id);
  const covered = due ? partDates(due.plan,entry.id) : [];
  const when = covered.length > 1 ? 'Paid ' + shortDate(entry.date).split(',')[0] + ' · ' + covered.length + ' months'
    : due ? paymentDates(entry.date,due.date) : entry.billId && entry.date > day ? 'Due ' + date : date;
  const amount = fixed(entry.cents,expense ? '−' : '+');
  return <Touch role={edit ? 'button' : undefined} disabled={!edit} onPress={edit}
    accessibilityLabel={(edit ? 'Edit ' : '') + label + ', ' + when + ', ' + (spoken ?? amount)}
    style={{flexDirection:'row',alignItems:'center',gap:9,minHeight:68,paddingVertical:10,paddingHorizontal:pill ? 15 : 0,
      borderRadius:pill ? 40 : 0,backgroundColor:colors.card}}>
    {expense && <View style={{width:38,height:38,borderRadius:20,alignItems:'center',justifyContent:'center',backgroundColor:colors.bg}}>
      <Icon size={21} name={picture(entry)} />
    </View>}
    <View style={{flex:1}}>
      <Txt numberOfLines={1} allowFontScaling size={15} weight={500}>{label}</Txt>
      <Txt size={13} line={18} color="label">{when}</Txt>
    </View>
    <Txt size={15} weight={600} adjustsFontSizeToFit numberOfLines={1} style={{maxWidth:'49%'}}
      color={hidden ? 'ink' : expense ? 'recent' : 'goal'}>{amount}</Txt>
  </Touch>;
}
