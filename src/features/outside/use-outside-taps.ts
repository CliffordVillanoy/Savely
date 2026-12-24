import { useRouter } from 'expo-router';
import { useEffect, useEffectEvent } from 'react';
import { onNotificationTap } from '../../data/notifications';
import { monthOf, today } from '../../domain/date';
import { useWallet } from '../../state/wallet';

/** A tap on a reminder opens the Expenses list of this month. App lock comes first, because it covers these pages. */
export function useOutsideTaps() {
  const router = useRouter();
  const { setMonth } = useWallet();
  const open = useEffectEvent(() => {
    setMonth(monthOf(today()));
    router.navigate('/expenses');
  });
  useEffect(() => onNotificationTap(() => open()), []);
}
