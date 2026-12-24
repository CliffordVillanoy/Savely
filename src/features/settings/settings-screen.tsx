import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { pickFile } from '../../data/files';
import { readBackup, type Data } from '../../domain/backup';
import { fullDate, shortDate } from '../../domain/date';
import { useSettings } from '../../state/settings';
import { useWallet } from '../../state/wallet';
import { Fields, SwitchField } from '../../ui/fields';
import { Screen } from '../../ui/screen';
import { useTabBarSpace } from '../../ui/tab-bar';
import { Note, Txt } from '../../ui/text';
import { BACKUP_FAILED, useTask } from '../../ui/use-task';
import { BillRemindersCard } from './bill-reminders-card';
import { CsvCard } from './csv-card';
import { LookAndLock } from './look-and-lock';
import { Row } from './row';

export function SettingsScreen() {
  const router = useRouter();
  const { entries, goals } = useWallet();
  const { lastBackup, reminder, save, backUp, replaceData } = useSettings();
  const { run, ask, box } = useTask();
  const empty = !entries.length && !goals.length;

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
      note: 'All your entries and goals will be deleted. You can’t undo this.',
      yes: 'Delete',
      onYes: () =>
        run(() => replace({ bills: [], entries: [], goals: [] }), { title: 'Your data could not be deleted.' }),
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
        <LookAndLock />
        <View style={styles.note}>
          <Note>
            App lock asks for your fingerprint or a PIN when you open Savely. While it is on, your phone can’t take
            screenshots of Savely.
          </Note>
        </View>
        <BillRemindersCard />
        <View style={styles.note}>
          <Note>
            Savely reminds you around 9:00 AM when a bill you marked “Every month” is due. Works without internet.
          </Note>
        </View>
        <Fields>
          <Row
            icon="upload-file"
            title="Back up"
            detail={`Last: ${lastBackup ? shortDate(lastBackup) : 'never'}`}
            disabled={empty}
            onPress={() => run(backUp, BACKUP_FAILED)}
          />
          <Row icon="restore-page" title="Restore backup" onPress={restore} />
          <SwitchField
            icon="notifications"
            name="Monthly reminder"
            on={reminder !== 'off'}
            onChange={(on) => run(() => save('reminder', on ? 'on' : 'off'), { title: 'Your choice could not be saved.' })}
          />
        </Fields>
        <View style={styles.note}>
          <Note>Deleting the app deletes your data. Save a backup file to keep it.</Note>
        </View>
        <CsvCard />
        <View style={styles.note}>
          <Note>CSV files open in Excel. They hold your Wallet entries, not your goals.</Note>
        </View>
        <Fields>
          <Row icon="delete" title="Delete all data" color="red" disabled={empty} onPress={deleteAll} />
        </Fields>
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
  content: { paddingHorizontal: 16, gap: 12 },
  centered: { textAlign: 'center' },
  note: { marginBottom: 16 },
  version: { marginTop: 16 },
});
