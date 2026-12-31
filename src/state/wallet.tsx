import { useIsFocused } from 'expo-router';
import { createContext, use, useDeferredValue, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { deleteAndStop, scheduleLegacyBills, saveEntry, type SaveEntry } from '../data/bills';
import { deleteEntry, insertEntries, readEntries } from '../data/entries';
import { readGoals } from '../data/goals';
import { readPlans } from '../data/dues';
import { added, edited, recurringExpense, removeExpense, setPayday, type Undo } from '../data/undo';
import type { Preference } from '../domain/payday';
import { useUndo } from './use-undo';
import { db } from '../data/open';
import { readSettings, saveSetting } from '../data/settings';
import { monthOf, today } from '../domain/date';
import type { Entry, NewEntry } from '../domain/entry';
import type { Goal } from '../domain/goal';

/** Every change is stored first, then shown. Each one throws when the phone could not store it. */
type Wallet = ReturnType<typeof useUndo> & {
  payday: Preference;
  savePayday: (value: NonNullable<Preference>, message: string) => void;
  day: string;
  completed: (action: Undo) => void;
  plans: ReturnType<typeof readPlans>;
  entries: Entry[];
  /** Read together with the entries, because money that was moved from Extra is in both. */
  goals: Goal[];
  /** The month chosen on Wallet and Insights, "2026-12". */
  month: string;
  setMonth: (month: string) => void;
  hidden: boolean;
  toggleHidden: () => void;
  saveEntry: (entry: NewEntry, how?: SaveEntry) => void;
  removeEntry: (id: number) => void;
  /** Deletes the entry and the later ones of its bill, which stops. */
  removeAndStop: (entry: Entry) => void;
  /** Adds all of them or none, and opens the newest month among them. */
  importEntries: (entries: NewEntry[]) => void;
  /** Shows what is stored now. */
  refresh: () => void;
  /** After all data was replaced: the same, in the current month. */
  startAgain: () => void;
};

const WalletContext = createContext<Wallet | null>(null);

const thisMonth = () => monthOf(today());
const read = () => ({ payday: JSON.parse(readSettings(db).payday ?? 'null') ?? undefined, entries: readEntries(db), goals: readGoals(db), plans: readPlans(db) });

/** False when the phone could not store the bills. The app still works, and tries again. */
function addBills(): boolean {
  try {
    scheduleLegacyBills(db);
    return true;
  } catch {
    return false;
  }
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [begun] = useState(() => (addBills() ? thisMonth() : '')); // before the entries are read
  const [stored, setStored] = useState(read);
  const [month, setMonth] = useState(thisMonth);
  const [hidden, setHidden] = useState(() => readSettings(db).hidden === 'yes');
  const [day, setDay] = useState(today);
  const reload = () => setStored(read());
  const feedback = useUndo(reload);
  const refresh = (action?: Undo) => { feedback.offer(action); reload(); };

  // A new month can start while the app is open, or while it waits in the background.
  const filled = useRef(begun);
  useEffect(() => {
    const check = () => {
      setDay(today());
      if (filled.current === thisMonth() || !addBills()) return;
      const previous = filled.current;
      setMonth(selected => selected === previous ? thisMonth() : selected);
      filled.current = thisMonth();
      setStored(read());
    };
    const timer = setInterval(check, 60_000);
    const back = AppState.addEventListener('change', (state) => state === 'active' && check());
    return () => {
      clearInterval(timer);
      back.remove();
    };
  }, []);

  return (
    <WalletContext
      value={{
        ...stored,
        ...feedback,
        day,
        completed: refresh,
        savePayday: (value,message) => {
          const action = setPayday(db,JSON.stringify(value),message);
          refresh(value === 'skip' ? undefined : action);
        },
        month,
        setMonth,
        hidden,
        toggleHidden: () => {
          setHidden(!hidden);
          try {
            saveSetting(db, 'hidden', hidden ? 'no' : 'yes');
          } catch {
            // Hiding must always work, also when the phone cannot store the choice.
          }
        },
        saveEntry: (entry, how = {}) => {
          if (how.monthly && !how.was?.billId) refresh(recurringExpense(db,entry,how.was));
          else {
            const id = saveEntry(db, entry, how, thisMonth());
            refresh(!how.was ? added(db,id,entry.label) : !how.was.billId ? edited(db,how.was) : undefined);
          }
          setMonth(monthOf(entry.date)); // follow the entry, so it never seems lost
        },
        removeEntry: (id) => {
          const entry = stored.entries.find(row => row.id === id);
          if (entry?.type === 'expense' && !entry.goalId) refresh(removeExpense(db,stored,entry));
          else { deleteEntry(db,id); refresh(); }
        },
        removeAndStop: (entry) => {
          deleteAndStop(db, entry);
          refresh();
        },
        importEntries: (entries) => {
          insertEntries(db, entries);
          refresh();
          setMonth(monthOf(entries.reduce((newest, { date }) => (date > newest ? date : newest), '')));
        },
        refresh,
        startAgain: () => {
          addBills(); // a backup can be months old
          refresh();
          setMonth(thisMonth());
        },
      }}
    >
      {children}
    </WalletContext>
  );
}

/** Goes around each tab. A change shows on the visible tab first, and on the hidden ones when there is time. */
export function WalletInTab({ children }: { children: ReactNode }) {
  const wallet = useWallet();
  const later = useDeferredValue(wallet);
  return <WalletContext value={useIsFocused() ? wallet : later}>{children}</WalletContext>;
}

export function useWallet(): Wallet {
  const wallet = use(WalletContext);
  if (!wallet) throw new Error('useWallet needs a WalletProvider');
  return wallet;
}
