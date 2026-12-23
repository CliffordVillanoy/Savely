import { createContext, use, useState, type ReactNode } from 'react';
import { deleteEntry, insertEntry, readEntries, updateEntry } from '../data/entries';
import { db } from '../data/open';
import { monthOf, today } from '../domain/date';
import type { Entry, NewEntry } from '../domain/entry';

type Wallet = {
  entries: Entry[];
  /** The month chosen on Wallet and Insights, "2026-12". */
  month: string;
  setMonth: (month: string) => void;
  hidden: boolean;
  toggleHidden: () => void;
  /** Saves first, then shows it. Throws when the phone could not save. */
  saveEntry: (entry: NewEntry, id?: number) => void;
  removeEntry: (id: number) => void;
  /** After all data was replaced: shows what is stored now, in the current month. */
  readAgain: () => void;
};

const WalletContext = createContext<Wallet | null>(null);

export function WalletProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState(() => readEntries(db));
  const [month, setMonth] = useState(() => monthOf(today()));
  const [hidden, setHidden] = useState(false);

  const saveEntry = (entry: NewEntry, id?: number) => {
    if (id === undefined) insertEntry(db, entry);
    else updateEntry(db, { ...entry, id });
    setEntries(readEntries(db));
    setMonth(monthOf(entry.date)); // follow the entry, so it never seems lost
  };
  const removeEntry = (id: number) => {
    deleteEntry(db, id);
    setEntries(readEntries(db));
  };
  const readAgain = () => {
    setEntries(readEntries(db));
    setMonth(monthOf(today()));
  };

  return (
    <WalletContext
      value={{
        entries,
        month,
        setMonth,
        hidden,
        toggleHidden: () => setHidden(!hidden),
        saveEntry,
        removeEntry,
        readAgain,
      }}
    >
      {children}
    </WalletContext>
  );
}

export function useWallet(): Wallet {
  const wallet = use(WalletContext);
  if (!wallet) throw new Error('useWallet needs a WalletProvider');
  return wallet;
}
