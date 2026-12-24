import { openSettings } from 'expo-linking';
import { View } from 'react-native';
import { askToNotify } from '../../data/notifications';
import { useSettings } from '../../state/settings';
import { Segmented } from '../../ui/controls';
import { Fields, SwitchField } from '../../ui/fields';
import { useTask } from '../../ui/use-task';
import { ChoiceRow } from './row';

const DAYS = [
  { value: '0', title: '0' },
  { value: '1', title: '1' },
  { value: '3', title: '3' },
] as const;
const NOT_SAVED = { title: 'Your choice could not be saved.' };

export function BillRemindersCard() {
  const { billReminders, daysBefore = '1', save } = useSettings();
  const { run, ask, box } = useTask();
  const on = billReminders === 'on';

  const turn = (next: boolean) =>
    run(async () => {
      if (!next) save('billReminders', 'off');
      else if (await askToNotify()) save('billReminders', 'on');
      else
        ask({
          title: 'Savely can’t remind you',
          note: 'Allow notifications in the settings of your phone first.',
          yes: 'Open phone settings',
          onYes: () => run(openSettings, { title: 'The settings could not be opened.' }),
          no: 'Cancel',
          calm: true,
        });
    }, NOT_SAVED);

  return (
    <View>
      <Fields>
        <SwitchField icon="event-upcoming" name="Bill reminders" on={on} onChange={turn} />
        {on && (
          <ChoiceRow icon="schedule" title="Days before" width={152}>
            <Segmented
              small
              label="Days before"
              options={DAYS}
              value={daysBefore}
              onChange={(days) => run(() => save('daysBefore', days), NOT_SAVED)}
            />
          </ChoiceRow>
        )}
      </Fields>
      {box}
    </View>
  );
}
