import { StyleSheet, View } from 'react-native';
import { monthOf, shortDate, today } from '../../domain/date';
import { backupDue } from '../../domain/reminder';
import { useSettings } from '../../state/settings';
import { useWallet } from '../../state/wallet';
import { Card, IconButton } from '../../ui/controls';
import { Touch } from '../../ui/touch';
import { Txt } from '../../ui/text';
import { BACKUP_FAILED, useTask } from '../../ui/use-task';

/** Asks for a backup when the last one is a month old. */
export function BackupCard() {
  const { entries, month } = useWallet();
  const { save, backUp, ...settings } = useSettings();
  const { run, box } = useTask();
  const due = month === monthOf(today()) && backupDue(settings, entries, today());
  if (!due) return null;
  return (
    <Card style={styles.card}>
      <View style={styles.text}>
        <Txt weight={600}>Back up your data</Txt>
        <Txt size={15} line={20} color="label">
          {settings.lastBackup ? `Last: ${shortDate(settings.lastBackup)}` : 'No backup yet'}
        </Txt>
      </View>
      <Touch role="button" onPress={() => run(backUp, BACKUP_FAILED)} style={{ padding: 12 }}>
        <Txt size={16} weight={500}>Back up</Txt>
      </Touch>
      <IconButton
        icon="close"
        size={20}
        color="label"
        label="Not now"
        onPress={() => run(() => save('reminderHidden', today()), { title: 'Your choice could not be saved.' })}
      />
      {box}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingRight: 6 },
  text: { flex: 1 },
});
