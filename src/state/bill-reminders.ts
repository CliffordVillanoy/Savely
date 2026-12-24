import { useEffect, useEffectEvent } from 'react';
import { AppState } from 'react-native';
import { readBills } from '../data/bills';
import { mayNotify, planNotifications } from '../data/notifications';
import { db } from '../data/open';
import { planReminders } from '../domain/bill-reminders';
import { useSettings } from './settings';
import { useWallet } from './wallet';

/** Plans the reminders again after every change that they depend on, and each time Savely comes back. */
export function useBillReminders() {
  const { entries, hidden } = useWallet();
  const { billReminders, daysBefore = '1', lock = 'off', save } = useSettings();

  const plan = useEffectEvent(async () => {
    try {
      const on = billReminders === 'on';
      const allowed = on && (await mayNotify());
      if (on && !allowed) save('billReminders', 'off'); // taken away in the settings of the phone
      const secret = hidden || lock !== 'off';
      await planNotifications(
        allowed
          ? planReminders({ bills: readBills(db), entries, before: Number(daysBefore), secret, now: new Date() })
          : [],
      );
    } catch {
      // The next change or start tries again.
    }
  });

  useEffect(() => {
    plan();
  }, [entries, hidden, billReminders, daysBefore, lock]);
  useEffect(() => {
    const back = AppState.addEventListener('change', (state) => {
      if (state === 'active') plan();
    });
    return () => back.remove();
  }, []);
}
