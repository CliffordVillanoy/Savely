import { useEffect, useEffectEvent, useRef } from 'react';
import { AppState } from 'react-native';
import { readBills } from '../data/bills';
import { mayNotify, planNotifications } from '../data/notifications';
import { db } from '../data/open';
import { planReminders } from '../domain/bill-reminders';
import { dueReminders, type Offset } from '../domain/dues';
import { useSettings } from './settings';
import { useWallet } from './wallet';

/** Plans the reminders again after every change that they depend on, and each time Savely comes back. */
export function useBillReminders() {
  const { entries, hidden, plans } = useWallet();
  const { dueAlerts = '[1]', duesEnabled, billReminders, daysBefore = '1', lock = 'off', save } = useSettings();
  const revision = useRef(0);

  const plan = useEffectEvent(async () => {
    try {
      const request = ++revision.current;
      const on = billReminders === 'on';
      const enabled = duesEnabled === 'on';
      const allowed = (on || enabled) && (await mayNotify());
      if (request !== revision.current) return;
      if (on && !allowed) save('billReminders', 'off'); // taken away in the settings of the phone
      const secret = hidden || lock !== 'off';
      const now = new Date();
      const reminders = allowed && on
        ? planReminders({ bills: readBills(db), entries, before: Number(daysBefore), secret, now }) : [];
      if (allowed && enabled) reminders.push(...dueReminders(plans, JSON.parse(dueAlerts) as Offset[], secret, now));
      else if (allowed && on) reminders.push(...dueReminders(plans.filter(p => p.legacyReminder),[Number(daysBefore) as Offset],secret,now));
      await planNotifications(reminders);
    } catch {
      // The next change or start tries again.
    }
  });

  useEffect(() => {
    plan();
  }, [entries, hidden, billReminders, daysBefore, lock, plans, dueAlerts, duesEnabled]);
  useEffect(() => {
    const back = AppState.addEventListener('change', (state) => {
      if (state === 'active') plan();
    });
    return () => back.remove();
  }, []);
}
