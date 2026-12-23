import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, useColorScheme, View } from 'react-native';
import { pickFile, saveFile } from '../../data/backup-file';
import { packBackup, readBackup, type Data } from '../../domain/backup';
import { fullDate, shortDate, today } from '../../domain/date';
import { useGoals } from '../../state/goals';
import { useSettings } from '../../state/settings';
import { useWallet } from '../../state/wallet';
import { Segmented } from '../../ui/controls';
import { Fields } from '../../ui/fields';
import { Icon } from '../../ui/icon';
import type { ICONS } from '../../ui/icons';
import { Screen } from '../../ui/screen';
import { PageQuestion, type Question } from '../../ui/sheet';
import { useTabBarSpace } from '../../ui/tab-bar';
import { Txt } from '../../ui/text';
import { Touch } from '../../ui/touch';

const LOOKS = [
  { value: 'light', title: 'Light' },
  { value: 'dark', title: 'Dark' },
] as const;
const VERSION = Constants.expoConfig?.version?.split('.').slice(0, 2).join('.'); // "0.1.0" shows as "0.1"

export function SettingsScreen() {
  const router = useRouter();
  const { entries } = useWallet();
  const { goals } = useGoals();
  const { lastBackup, saveLook, saveLastBackup, replaceData } = useSettings();
  const look = useColorScheme() === 'dark' ? 'dark' : 'light';
  const [question, setQuestion] = useState<Question | null>(null);
  const busy = useRef(false);
  const empty = !entries.length && !goals.length;

  /** Runs one thing at a time: a second tap must not open Android's screen twice. */
  const run = async (task: () => void | Promise<void>, failed: Omit<Question, 'yes' | 'onYes' | 'no'>) => {
    if (busy.current) return;
    busy.current = true;
    try {
      await task();
    } catch {
      setQuestion({ ...failed, no: 'OK' });
    }
    busy.current = false;
  };

  const choose = (next: typeof look) =>
    run(() => saveLook(next), { title: 'Your choice could not be saved.', note: 'Please try again.' });

  const backUp = () =>
    run(
      async () => {
        const date = today();
        if (await saveFile(`savely-${date}.json`, packBackup(entries, goals, date))) saveLastBackup(date);
      },
      { title: 'Your data could not be backed up.', note: 'Please try again.' },
    );

  const replace = (data: Data, failed: string) =>
    run(
      () => {
        setQuestion(null);
        replaceData(data);
        router.navigate('/');
      },
      { title: failed, note: 'Please try again.' },
    );

  const restore = async () => {
    let chosen: Data | undefined;
    await run(
      async () => {
        const text = await pickFile();
        if (text === null) return;
        const backup = readBackup(text);
        if (!backup) throw new Error('Not a Savely backup');
        if (empty) chosen = backup; // nothing to lose, so no question
        else
          setQuestion({
            title: 'Are you sure?',
            note: `Your data will be replaced by the backup from ${fullDate(backup.date)}. You can’t undo this.`,
            yes: 'Restore',
            no: 'Cancel',
            onYes: () => replace(backup, 'Your data could not be restored.'),
          });
      },
      { title: 'This file can’t be restored.' },
    );
    if (chosen) replace(chosen, 'Your data could not be restored.');
  };

  const deleteAll = () =>
    setQuestion({
      title: 'Are you sure?',
      note: 'All your entries and goals will be deleted. You can’t undo this.',
      yes: 'Delete',
      no: 'Cancel',
      onYes: () => replace({ entries: [], goals: [] }, 'Your data could not be deleted.'),
    });

  return (
    <Screen>
      <ScrollView
        showsVerticalScrollIndicator={false}
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: useTabBarSpace() }]}
      >
        <Txt size={20} line={44} weight={600} role="heading" style={styles.centered}>
          Settings
        </Txt>
        <Fields>
          <View style={styles.row}>
            <Icon name="contrast" />
            <Txt style={styles.title}>Appearance</Txt>
            <View style={styles.looks}>
              <Segmented small label="Appearance" options={LOOKS} value={look} onChange={choose} />
            </View>
          </View>
        </Fields>
        <Fields>
          <Row
            icon="upload-file"
            title="Back up"
            detail={`Last: ${lastBackup ? shortDate(lastBackup) : 'never'}`}
            disabled={empty}
            onPress={backUp}
          />
          <Row icon="restore-page" title="Restore backup" onPress={restore} />
        </Fields>
        <Txt size={13} line={18} color="label" style={styles.warning}>
          Deleting the app deletes your data. Save a backup file to keep it.
        </Txt>
        <Fields>
          <Row icon="delete" title="Delete all data" color="red" disabled={empty} onPress={deleteAll} />
        </Fields>
        <Txt size={13} line={18} color="label" style={[styles.centered, styles.version]}>
          v{VERSION}
        </Txt>
      </ScrollView>
      {question && <PageQuestion {...question} onNo={() => setQuestion(null)} />}
    </Screen>
  );
}

type RowProps = {
  icon: keyof typeof ICONS;
  title: string;
  detail?: string;
  color?: 'ink' | 'red';
  disabled?: boolean;
  onPress: () => void;
};

function Row({ icon, title, detail, color = 'ink', disabled, onPress }: RowProps) {
  const shown = disabled ? 'disabledIcon' : color;
  return (
    <Touch
      role="button"
      accessibilityLabel={detail ? `${title}, ${detail}` : title}
      disabled={disabled}
      onPress={onPress}
      style={styles.row}
    >
      <Icon name={icon} color={shown} />
      <Txt color={shown} style={styles.title}>
        {title}
      </Txt>
      {detail && (
        <Txt size={15} line={20} color={disabled ? 'disabledIcon' : 'label'}>
          {detail}
        </Txt>
      )}
    </Touch>
  );
}

const styles = StyleSheet.create({
  scroll: { marginHorizontal: -16 },
  content: { paddingHorizontal: 16, gap: 12 },
  centered: { textAlign: 'center' },
  row: { height: 54, flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { flex: 1 },
  looks: { width: 152 },
  warning: { paddingHorizontal: 16, marginBottom: 16 },
  version: { marginTop: 16 },
});
