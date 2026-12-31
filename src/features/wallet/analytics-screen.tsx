import { router, useLocalSearchParams } from 'expo-router';
import { Fragment, useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, useColorScheme, useWindowDimensions, View } from 'react-native';
import { FIRST_MONTH } from '../../domain/date';
import { formatPeso } from '../../domain/money';
import { analytics, periods, type Period } from '../../domain/wallet-analytics';
import { useWallet } from '../../state/wallet';
import { Amount } from '../../ui/amount';
import { Card } from '../../ui/controls';
import { Icon } from '../../ui/icon';
import { Screen, TitleBar } from '../../ui/screen';
import { useTabBarSpace } from '../../ui/tab-bar';
import { Txt } from '../../ui/text';
import { useColors } from '../../ui/theme';
import { Touch } from '../../ui/touch';
import { SpendingNote } from '../overview/label-list';
import { EyeButton } from './eye-button';
import { Separator, Transaction } from './transaction';
import { useMoney } from './use-money';

type Report = ReturnType<typeof analytics>;

function useReport(filter?: {period:Period; index:number}) {
  const params = useLocalSearchParams<{metric:string;month:string;group?:string;period?:Period;index?:string}>();
  const { entries,goals,day,month } = useWallet();
  const origin = /^20\d\d-(0[1-9]|1[0-2])$/.test(params.month) ? params.month : month;
  const metric = params.metric === 'savings' ? 'savings' : 'expenses';
  const period = filter?.period ?? params.period ?? 'This month';
  const index = filter?.index ?? Number(params.index ?? -1);
  const data = useMemo(() => analytics(entries,goals,metric,origin,day,period,index),
    [entries,goals,metric,origin,day,period,index]);
  return {data,origin,metric,group:params.group};
}

function Plot({ data, savings, annual, select }: {data:Report; savings:boolean; annual:boolean; select:(index:number)=>void}) {
  const { hidden,toggleHidden } = useWallet();
  const dark = useColorScheme() === 'dark';
  const color = savings ? dark ? '#26a873' : '#167a50' : dark ? '#e96352' : '#ce4035';
  const peak = Math.max(1,...data.intervals.map(i=>i.cents));
  return <Card>
    <View style={styles.line}>
      <Txt weight={600} size={16} style={styles.fill}>{annual ? 'Quarterly' : 'Weekly'} {savings ? 'savings' : 'spending'}</Txt>
      <Txt size={14} color="label">{data.heading}</Txt>
    </View>
    <View style={styles.plot}>
      {data.intervals.map((interval,i) => {
        const chosen = interval === data.selected;
        const amount = hidden ? '' : formatPeso(interval.cents);
        return <Touch key={interval.label} role="button" aria-pressed={chosen}
          accessibilityLabel={hidden ? interval.label : interval.label + ', ' + amount}
          style={[styles.column,hidden && {height:44}]} onPress={() => select(chosen ? -1 : i)}>
          {!hidden && <>
            <Txt size={13} line={18} weight={600} numberOfLines={1} adjustsFontSizeToFit>{amount}</Txt>
            <View style={{width:'88%',height:interval.cents ? Math.max(3,94*interval.cents/peak) : 0,
              borderTopLeftRadius:11,borderTopRightRadius:11,borderBottomLeftRadius:4,borderBottomRightRadius:4,
              opacity:data.selected && !chosen ? 0.3 : 1,backgroundColor:color}} />
          </>}
          <Txt color={chosen ? 'ink' : 'label'} weight={chosen ? 700 : 400} size={13} line={20}
            numberOfLines={1} adjustsFontSizeToFit>{interval.label}</Txt>
        </Touch>;
      })}
      {hidden && <View style={styles.mask}>
        <Txt size={15} color="label">Chart hidden</Txt>
        <Touch role="button" onPress={toggleHidden} style={styles.action}>
          <Txt color="goal" weight={600} size={15}>Show chart and amounts</Txt>
        </Touch>
      </View>}
    </View>
  </Card>;
}

function Total({label,cents}: {label:string;cents:number}) {
  const {fixed,spoken} = useMoney();
  return <>
    <Txt size={14} color="label" style={styles.center}>{label}</Txt>
    <Amount center smallDecimals roll size={40} line={50} text={fixed(cents)} spoken={spoken} />
  </>;
}

export function AnalyticsScreen() {
  const [period,choose] = useState<Period>('This month');
  const [index,select] = useState(-1);
  const {data,metric,origin} = useReport({period,index});
  const {fixed,money} = useMoney();
  const {width,fontScale} = useWindowDimensions();
  const compact = width / fontScale < 315;
  const colors = useColors();
  const paddingBottom = useTabBarSpace();
  const savings = metric === 'savings';
  const title = savings ? 'Savings' : 'Expenses';
  const verb = savings ? 'saved' : 'spent';
  const {comparison,breakdown,intervalLabel} = data;
  const change = comparison?.change ?? 0;
  const better = savings ? change >= 0 : change <= 0;
  const open = (group?:string) => router.push({pathname:'/activity',params:{
    month:origin,metric,period,index:String(group ? index : -1),group:group ?? 'all',
  }});
  return <Screen>
    <TitleBar title={title} size={24} back="Back to Wallet" onBack={() => router.back()} right={<EyeButton />} />
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom}}>
      <View style={[styles.switch,{backgroundColor:colors.card}]}>
        {periods.map(p => <Touch key={p} role="button" aria-selected={period === p}
          disabled={p === 'Last month' && origin === FIRST_MONTH}
          onPress={() => {choose(p);select(-1);}} style={[styles.choice,period === p && {backgroundColor:colors.ink}]}>
          <Txt allowFontScaling maxFontSizeMultiplier={1.15} size={14} weight={period === p ? 600 : 500} color={period === p ? 'onInk' : 'ink'}
            adjustsFontSizeToFit numberOfLines={1}>{p}</Txt>
        </Touch>)}
      </View>
      <View style={{paddingVertical:15}}>
        <Total label={'Total ' + verb + ' · ' + data.dates} cents={data.total} />
        {comparison && <Txt size={14} style={styles.center} weight={500} color={!change ? 'label' : better ? 'goal' : 'red'}>
          {change ? Math.abs(change) + '% ' + (change > 0 ? 'more ' : 'less ') + verb + ' than ' : 'Same as '}{comparison.range}
        </Txt>}
      </View>
      {!data.total ? <Card style={styles.empty}>
        <Icon name={savings ? 'goal' : 'Bills'} size={32} />
        <Txt weight={600}>No {metric} yet</Txt>
        <Txt color="label" size={15}>{savings ? 'Your first savings entry will appear here.' : 'Recorded expenses will appear here.'}</Txt>
        <Touch role="button" style={styles.action} onPress={() => router.back()}><Txt color="goal" weight={600}>Back to Wallet</Txt></Touch>
      </Card> : <>
        <Plot data={data} savings={savings} annual={period === 'This year'} select={select} />
        <Card style={{marginTop:10,paddingVertical:6}}>
          <View style={styles.line}>
            <Txt size={16} weight={600} style={styles.fill}>{intervalLabel ?? (savings ? 'Savings by goal' : 'Spending by category')}</Txt>
            <Touch role="button" style={styles.action} onPress={() => intervalLabel ? select(-1) : open()}>
              <Txt size={14} color="label">{intervalLabel ? 'Full period' : 'See all'}</Txt>
            </Touch>
          </View>
          {intervalLabel && <Txt weight={600} size={15}>{fixed(data.subtotal)}</Txt>}
          {!breakdown.length && <Txt color="label" size={15} style={styles.action}>No entries in this interval</Txt>}
          {breakdown.map(({id,name,percent,cents,entries},i) => <Fragment key={id}>
            {i > 0 && <Separator />}
            <Touch role="button" onPress={() => open(id)} style={[styles.line,{minHeight:48}]}
              accessibilityLabel={name + ', ' + (percent || 'less than 1') + '%, ' + fixed(cents) + ', view entries'}>
              {!savings && <Icon size={21} name={id === 'Medicine' ? 'medicine' : entries[0].icon ?? 'receipt'} />}
              <View style={[styles.fill,compact ? {paddingVertical:6} : styles.line]}>
                <Txt allowFontScaling size={15} style={!compact && styles.fill}>{name}</Txt>
                <View style={[styles.line,!compact && {maxWidth:'56%'}]}>
                  <Txt size={13} color="label">{percent || '<1'}%</Txt>
                  <Txt size={15} weight={600} adjustsFontSizeToFit numberOfLines={1} style={{flexShrink:1}}>{money(cents)}</Txt>
                </View>
              </View>
              <Icon name="chevron-right" size={15} color="label" />
            </Touch>
          </Fragment>)}
        </Card>
        {!data.selected && breakdown[0] && <SpendingNote name={breakdown[0].name} percent={breakdown[0].percent+'%'} savings={savings} />}
      </>}
    </ScrollView>
  </Screen>;
}

export function ActivityScreen() {
  const {data,metric,group} = useReport();
  const colors = useColors();
  const all = group === 'all';
  const picked = data.breakdown.find(g=>g.id === group);
  const title = all ? 'All ' + metric : picked?.name ?? 'Entries';
  const rows = all ? data.rows : picked?.entries ?? [];
  return <Screen>
    <TitleBar title={title} size={22} back="Back to analytics" onBack={() => router.back()} right={<EyeButton />} />
    <Card><Total label={data.intervalLabel ?? data.dates} cents={all ? data.total : picked?.cents ?? 0} /></Card>
    <FlatList data={rows} keyExtractor={e=>String(e.id)}
      renderItem={({item,index}) => <View style={{backgroundColor:colors.card,paddingHorizontal:14,
        borderBottomLeftRadius:index === rows.length-1 ? 20 : 0,borderBottomRightRadius:index === rows.length-1 ? 20 : 0}}>
        {index > 0 && <Separator />}<Transaction entry={item} />
      </View>}
      ListEmptyComponent={<Txt style={styles.center}>No entries</Txt>}
      style={{borderRadius:20}} contentContainerStyle={{paddingBottom:useTabBarSpace()}} />
  </Screen>;
}

const styles = StyleSheet.create({
  line:{flexDirection:'row',alignItems:'center',gap:7},
  fill:{flex:1},
  center:{textAlign:'center'},
  switch:{flexDirection:'row',borderRadius:26,padding:3},
  choice:{flex:1,minHeight:44,paddingHorizontal:5,borderRadius:24,alignItems:'center',justifyContent:'center'},
  plot:{flexDirection:'row',height:148,marginTop:6,alignItems:'flex-end',gap:4},
  column:{flex:1,height:148,justifyContent:'flex-end',alignItems:'center',gap:5},
  mask:{position:'absolute',top:0,left:0,right:0,bottom:38,alignItems:'center',justifyContent:'center'},
  action:{minHeight:44,justifyContent:'center'},
  empty:{alignItems:'center',gap:10,paddingVertical:32},
});
