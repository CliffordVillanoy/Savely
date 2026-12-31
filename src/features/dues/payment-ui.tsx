import { useColorScheme, View } from 'react-native';
import { forecast } from '../../domain/forecast';
import { walletNotice } from '../../domain/payments';
import { monthOf, shortDate } from '../../domain/date';
import Svg, { Path } from 'react-native-svg';
import { paymentTiming, type Due } from '../../domain/dues';
import type { NewEntry } from '../../domain/entry';
import { walletAmount, walletMonth } from '../../domain/wallet';
import { useWallet } from '../../state/wallet';
import { Txt } from '../../ui/text';
import { useColors } from '../../ui/theme';
import { Touch } from '../../ui/touch';

export function LinkAction({ title, onPress }: { title: string; onPress: () => void }) {
  return <Touch role="button" onPress={onPress} style={{ minHeight: 44, justifyContent: 'center', alignItems: 'center' }}>
    <Txt weight={600}>{title}</Txt>
  </Touch>;
}

export function WalletNotice({ paid, due }: { paid: string; due: string }) {
  const message = walletNotice(paid,due);
  return message ? <Hint>{message}</Hint> : null;
}

export function Hint({ children }: { children: string }) {
  const dark = useColorScheme() === 'dark';
  return <View style={{ backgroundColor: dark ? '#483B21' : '#FFF3CC', padding: 12, borderRadius: 12 }}>
    <Txt size={14} line={19} style={{ color: dark ? '#FFF4D6' : '#372A0E' }}>{children}</Txt>
  </View>;
}

export function scheduled({ plan, date }: Due) {
  const repeat = plan.standalone ? '' : plan.kind === 'Installment' ? ' · Monthly payment' : !plan.count ? ' · Monthly bill' : '';
  return plan.name + repeat + ' · ' + shortDate(date);
}

export function TimingNote({ timing }: { timing: NonNullable<ReturnType<typeof paymentTiming>> }) {
  const dark = useColorScheme() === 'dark';
  const { late, title, detail } = timing;
  const colors = useColors();
  const color = late ? colors.red : colors.amber;
  const backgroundColor = late ? (dark ? '#413536' : '#F9EBEA') : (dark ? '#4B3D21' : '#FFF1C2');
  return <View accessible style={{ backgroundColor, flexDirection: 'row', gap: 10, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 15 }}>
    <Svg width={20} height={20} viewBox="0 0 24 24" accessible={false}>
      <Path d={detail && !late ? 'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4' : 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2'}
        stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
    <View style={{ flex: 1, gap: 2 }}>
      <Txt size={15} line={20} weight={600} style={{ color }}>{title}</Txt>
      {detail && <Txt size={14} line={20} style={{ color }}>{detail}</Txt>}
    </View>
  </View>;
}

export function Balance({ expense, existing, due }: { expense: NewEntry; existing?: boolean; due?: Due }) {
  const { entries, hidden, payday, plans, day } = useWallet();
  const estimate = due && !hidden && payday && payday !== 'skip' && !payday.hidden ?
    forecast(existing ? entries : [...entries,expense],plans,payday,day) : undefined;
  const reserved = estimate?.items.find(d => d.plan.id === due?.plan.id && d.date === due.date);
  const remaining = estimate && reserved ? estimate.left + reserved.plan.cents : undefined;
  const month = monthOf(expense.date);
  const balance = (rows: NewEntry[]) => {
    const { extra, overspent } = walletMonth(rows, month);
    return walletAmount(extra + overspent, hidden);
  };
  return existing ? <Txt>Balance unchanged · {balance(entries)}</Txt> : <>
    <Txt>Available now · {balance(entries)}</Txt>
    <Txt weight={600}>After payment · {balance([...entries,expense])}</Txt>
    {remaining !== undefined && <>
      <View>
        <Txt>{remaining < 0 ? 'Shortfall after remaining dues' : 'Left after remaining dues'}</Txt>
        <Txt weight={600} color={remaining < 0 ? 'red' : 'ink'}>{walletAmount(Math.abs(remaining),hidden)}</Txt>
      </View>
      <Hint>The estimate already accounts for this payment.</Hint>
    </>}
  </>;
}
