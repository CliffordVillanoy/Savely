import { createContext, use, useState, type ReactNode } from 'react';
import { Appearance } from 'react-native';
import { replaceAll } from '../data/backup';
import { readBills } from '../data/bills';
import { saveFile } from '../data/files';
import { db } from '../data/open';
import { readSettings, saveSetting, type Settings } from '../data/settings';
import { packBackup, type Data } from '../domain/backup';
import { today } from '../domain/date';
import { useWallet } from './wallet';

type SettingsState = Settings & {
  save: <K extends keyof Settings>(name: K, value: NonNullable<Settings[K]>) => void;
  /** Saves all data in a file that the user chooses. Nothing changes when the user goes back. */
  backUp: () => Promise<void>;
  /** Puts `data` in place of all bills, entries and goals. Throws, and changes nothing, when that fails. */
  replaceData: (data: Data) => void;
};

const SettingsContext = createContext<SettingsState | null>(null);

// Before the first screen is drawn. Without a choice, the app follows the phone.
const { look: savedLook } = readSettings(db);
if (savedLook) Appearance.setColorScheme(savedLook);

/** Goes inside WalletProvider: it replaces what that shows. */
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(() => readSettings(db));
  const { entries, goals, plans, startAgain } = useWallet();

  const save: SettingsState['save'] = (name, value) => {
    saveSetting(db, name, value);
    const now = readSettings(db);
    if (now.look && now.look !== settings.look) Appearance.setColorScheme(now.look);
    setSettings(now);
  };

  return (
    <SettingsContext
      value={{
        ...settings,
        save,
        backUp: async () => {
          const date = today();
          const text = packBackup({ plans, bills: readBills(db), entries, goals }, date);
          if (await saveFile(`savely-${date}.json`, 'application/json', text)) save('lastBackup', date);
        },
        replaceData: (data) => {
          replaceAll(db, data);
          startAgain();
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
