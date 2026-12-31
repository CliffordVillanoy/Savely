import { useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';
import { readSettings, saveSetting } from '../../data/settings';
import { db } from '../../data/open';
import { centsToInput, inputToCents } from '../../domain/amount-input';
import { monthName, monthOf, shortDate } from '../../domain/date';
import type { Plan } from '../../domain/dues';
import type { Entry, NewEntry } from '../../domain/entry';
import { balances, savingsEstimate } from '../../domain/planning';
import { useWallet } from '../../state/wallet';
import { Card } from '../../ui/controls';
import { Txt, FONT } from '../../ui/text';
import { useColors } from '../../ui/theme';
import { Touch } from '../../ui/touch';
import { useMoney } from './use-money';

export function MoneyField({label,input,change}:{label:string;input:string;change:(text:string)=>void}) {
  const colors = useColors();
  return <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
    <Txt size={15} weight={500}>{label}</Txt>
    <TextInput accessibilityLabel={label} keyboardType="decimal-pad" selectTextOnFocus value={input}
      placeholder="0.00" placeholderTextColor={colors.label}
      style={{flex:1,minHeight:46,textAlign:'right',fontFamily:FONT[600],color:colors.ink,fontSize:19}}
      onChangeText={s => { const clean = s.replace(/,/g,''); if (/^\d{0,7}(\.\d{0,2})?$/.test(clean)) change(clean); }} />
  </View>;
}

export function Preview({row,was,plans,remove=false}:{row:NewEntry;was?:Entry;plans?:Plan[];remove?:boolean}) {
  const wallet = useWallet();
  const {hidden,money} = useMoney();
  if (hidden || !row.cents) return null;
  const rows:NewEntry[] = was ? wallet.entries.filter(e => e.id !== was.id) : [...wallet.entries];
  if (!remove) rows.push(row);
  const month = monthOf(row.date);
  const before = balances(wallet.entries,wallet.plans,wallet.payday,wallet.day,month);
  const after = balances(rows,plans ?? wallet.plans,wallet.payday,wallet.day,month);
  const line = (title:string,a:number,b:number) => <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',columnGap:8}}>
    <Txt size={14} color="label">{title}</Txt>
    <Txt size={14} weight={600} color={b < 0 ? 'red':'ink'}>{money(a)} → {money(b)}</Txt>
  </View>;
  return <Card style={{gap:4,marginVertical:4}}>
    <Txt size={14} weight={600}>{monthName(month)} · Before → After</Txt>
    {line('Available',before.available,after.available)}
    {before.view && after.view && <>
      {line('Unpaid dues',before.view.unpaid,after.view.unpaid)}
      {line('After dues',before.view.left,after.view.left)}
    </>}
    {after.gap > 0 && <Txt size={14} color="red">Savings shortfall · {money(after.gap)}</Txt>}
  </Card>;
}

export function SavingChoices({choose}:{choose:(input:string)=>void}) {
  const {day,entries,plans,payday} = useWallet();
  const {money} = useMoney();
  const colors = useColors();
  const [buffer,set] = useState(() => centsToInput(Number(readSettings(db).savingsBuffer ?? 0)));
  const [error,warn] = useState(false);
  const estimate = useMemo(() => savingsEstimate(entries,plans,payday,day,inputToCents(buffer)),[entries,plans,payday,day,buffer]);
  if (!estimate) return <Txt size={14} color="label">Enter your own amount. Estimates need a spending period and at least 14 days of history with 3 everyday spending days.</Txt>;
  const {suggested,living,history,unpaid,end} = estimate;
  const amounts = new Set([Math.floor(suggested/4),Math.floor(suggested/2),suggested]);
  return <Card style={{gap:6}}>
    <Txt weight={600}>Suggested savings · {money(suggested)}</Txt>
    <Txt size={14} color="label">Through {shortDate(end)}, allowing {money(unpaid)} for dues and about {money(living)} for daily needs based on {history} days.</Txt>
    <MoneyField label="Safety buffer (₱)" input={buffer} change={v => {
      set(v);
      try { saveSetting(db,'savingsBuffer',String(inputToCents(v))); warn(false); } catch { warn(true); }
    }} />
    {error && <Txt size={14} color="red">Buffer could not be saved.</Txt>}
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>
      {[...amounts].filter(n => n > 0).map(n => <Touch key={n} role="button" onPress={() => choose(centsToInput(n))}
        style={{backgroundColor:colors.bg,minHeight:44,paddingHorizontal:10,borderRadius:20,justifyContent:'center'}}>
        <Txt weight={600} size={14}>{money(n)}</Txt>
      </Touch>)}
    </View>
  </Card>;
}
