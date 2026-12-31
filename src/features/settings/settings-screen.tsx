import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { PaydaySheet } from '../wallet/payday-sheet';
import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, useColorScheme, View } from 'react-native';
import { pickFile } from '../../data/files';
import { readBackup, type Data } from '../../domain/backup';
import { fullDate, shortDate } from '../../domain/date';
import { useSettings } from '../../state/settings';
import { useWallet } from '../../state/wallet';
import { Segmented } from '../../ui/controls';
import { Fields, SwitchField } from '../../ui/fields';
import { Screen } from '../../ui/screen';
import { useTabBarSpace } from '../../ui/tab-bar';
import { Note, Txt } from '../../ui/text';
import { BACKUP_FAILED, useTask } from '../../ui/use-task';
import { BillRemindersCard } from './bill-reminders-card';
import { ChoiceRow, Row } from './row';

const LOOKS = [
  { value: 'light', title: 'Light' },
  { value: 'dark', title: 'Dark' },
] as const;
const LOCK_NAMES = { off: 'Off', finger: 'Fingerprint', pin: 'PIN' } as const;
const NOT_SAVED = { title: 'Your choice could not be saved.' };

/** Cards with their label above and, at times, a note below. */
const Group = ({ label, note, children }: { label: string; note?: string; children: ReactNode }) => (
  <View style={styles.group}>
    <Txt size={13} line={18} weight={600} color="label" role="heading" style={styles.label}>
      {label}
    </Txt>
    {children}
    {note && (
      <View style={styles.note}>
        <Note>{note}</Note>
      </View>
    )}
  </View>
);

export function SettingsScreen() {
  const router = useRouter();
  const look = useColorScheme() === 'dark' ? 'dark' : 'light';
  const { entries, goals, plans, payday } = useWallet();
  const [editingPayday, editPayday] = useState(false);
  const { lock = 'off', lastBackup, reminder, save, backUp, replaceData } = useSettings();
  const { run, ask, box } = useTask();
  const empty = !entries.length && !goals.length && !plans.length;

  const replace = (data: Data) => {
    replaceData(data);
    router.navigate('/');
  };

  const restore = () =>
    run(
      async () => {
        const file = await pickFile();
        if (!file) return;
        const backup = readBackup(new TextDecoder().decode(file.bytes));
        if (!backup) throw new Error('Not a Savely backup');
        const failed = { title: 'Your data could not be restored.' };
        if (empty) {
          // Nothing to lose, so no question.
          try {
            replace(backup);
          } catch {
            ask({ ...failed, note: 'Please try again.', no: 'OK' });
          }
        } else
          ask({
            title: 'Are you sure?',
            note: `Your data will be replaced by the backup from ${fullDate(backup.date)}. You can’t undo this.`,
            yes: 'Restore',
            onYes: () => run(() => replace(backup), failed),
            no: 'Cancel',
          });
      },
      { title: 'This file can’t be restored.', note: undefined },
    );

  const deleteAll = () =>
    ask({
      title: 'Are you sure?',
      note: 'All your entries, goals and dues will be deleted. You can’t undo this.',
      yes: 'Delete',
      onYes: () =>
        run(() => replace({ plans: [], bills: [], entries: [], goals: [] }), { title: 'Your data could not be deleted.' }),
      no: 'Cancel',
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
        <Group label="General">
          <Fields>
            <ChoiceRow icon="contrast" title="Appearance" width={152}>
              <Segmented
                small
                label="Appearance"
                options={LOOKS}
                value={look}
                onChange={(next) => run(() => save('look', next), NOT_SAVED)}
              />
            </ChoiceRow>
          </Fields>
        </Group>
        <Group label="Wallet">
          <Fields><Row icon="dues" title="Payday" detail={!payday || payday === 'skip' ? 'Not set' :
            payday.hidden ? 'Hidden' : payday.frequency} opens onPress={() => editPayday(true)} /></Fields>
        </Group>
        {editingPayday && <PaydaySheet close={() => editPayday(false)} />}
        <Group label="Security">
          <Fields>
            <Row
              icon="lock"
              title="App lock"
              detail={LOCK_NAMES[lock]}
              opens
              onPress={() => router.navigate('/settings/app-lock')}
            />
          </Fields>
        </Group>
        <Group
          label="Notification"
          note="Savely reminds you around 8:00 AM when a bill you marked “Every month” is due."
        >
          <BillRemindersCard />
        </Group>
        <Group label="Files" note="Deleting the app deletes your data. Save a backup file to keep it.">
          <Fields>
            <Row
              icon="upload-file"
              title="Back up"
              detail={`Last: ${lastBackup ? shortDate(lastBackup) : 'never'}`}
              disabled={empty}
              onPress={() => run(backUp, BACKUP_FAILED)}
            />
            <Row icon="restore-page" title="Restore backup" onPress={restore} />
            <Row
              icon="swap-vert"
              title="Import and export"
              opens
              onPress={() => router.navigate('/settings/import-export')}
            />
            <SwitchField
              icon="notifications"
              name="Backup reminder"
              on={reminder !== 'off'}
              onChange={(on) => run(() => save('reminder', on ? 'on' : 'off'), NOT_SAVED)}
            />
          </Fields>
        </Group>
        <Group label="Data">
          <Fields>
            <Row icon="delete" title="Delete all data" color="red" disabled={empty} onPress={deleteAll} />
          </Fields>
        </Group>
        <Txt size={13} line={18} color="label" style={[styles.centered, styles.version]}>
          v{Constants.expoConfig?.version}
        </Txt>
      </ScrollView>
      {box}
    </Screen>
  );
}

const styles = StyleSheet.create({
  scroll: { marginHorizontal: -16 },
  content: { paddingHorizontal: 16 },
  centered: { textAlign: 'center' },
  group: { marginTop: 24, gap: 8 },
  label: { paddingHorizontal: 16 },
  note: { marginTop: 4 },
  version: { marginTop: 28 },
});
