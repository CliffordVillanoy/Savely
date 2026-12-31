import { useRouter } from 'expo-router';
import { createContext, useEffect, useEffectEvent } from 'react';
import { onNotificationTap } from '../../data/notifications';
import { monthOf, today } from '../../domain/date';
import { useWallet } from '../../state/wallet';

export type DueTarget = { date: string; id: number; tap: number };
export const SelectDue = createContext<(target: DueTarget) => void>(() => {});
export const DueNotification = createContext<DueTarget | undefined>(undefined);

/** Retain the target while Android starts the tab navigator after unlock. */
export function useOutsideTaps(select: (target: DueTarget) => void) {
  const router = useRouter();
  const { setMonth } = useWallet();
  const open = useEffectEvent((due?: string, plan?: number) => {
    if (due) {
      select({ date: due, id: plan || 0, tap: Date.now() });
      requestAnimationFrame(() => router.navigate('/dues'));
      return;
    }
    setMonth(monthOf(today()));
    router.navigate('/expenses');
  });
  useEffect(() => onNotificationTap((due, plan) => open(due, plan)), []);
}
