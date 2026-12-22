import { createContext, use, useState, type ReactNode } from 'react';
import { Appearance } from 'react-native';
import { replaceAll } from '../data/backup';
import { db } from '../data/open';
import { readSettings, saveSetting, type Settings } from '../data/settings';
import type { Data } from '../domain/backup';
import { useGoals } from './goals';
import { useWallet } from './wallet';

type SettingsState = Settings & {
  saveLook: (look: NonNullable<Settings['look']>) => void;
  saveLastBackup: (date: string) => void;
  saveWelcomed: () => void;
  /** Puts `data` in place of all entries and goals. Throws, and changes nothing, when that fails. */
  replaceData: (data: Data) => void;
};

const SettingsContext = createContext<SettingsState | null>(null);

// Before the first screen is drawn. Without a choice, the app follows the phone.
const { look: savedLook } = readSettings(db);
if (savedLook) Appearance.setColorScheme(savedLook);

/** Goes inside WalletProvider and GoalsProvider: it replaces what they show. */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(() => readSettings(db));
  const { readAgain: readWallet } = useWallet();
  const { readAgain: readGoals } = useGoals();

  const show = () => setSettings(readSettings(db));

  return (
    <SettingsContext
      value={{
        ...settings,
        saveLook: (look) => {
          saveSetting(db, 'look', look);
          Appearance.setColorScheme(look);
          show();
        },
        saveLastBackup: (date) => {
          saveSetting(db, 'lastBackup', date);
          show();
        },
        saveWelcomed: () => {
          saveSetting(db, 'welcomed', 'yes');
          show();
        },
        replaceData: (data) => {
          replaceAll(db, data);
          readWallet();
          readGoals();
        },
      }}
    >
      {children}
    </SettingsContext>
  );
}

export function useSettings(): SettingsState {
  const settings = use(SettingsContext);
  if (!settings) throw new Error('useSettings needs a SettingsProvider');
  return settings;
}
