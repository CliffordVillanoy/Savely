import { confirmOwner, phoneLock } from '../../data/phone-lock';
import { useSettings } from '../../state/settings';
import { Fields, SwitchField } from '../../ui/fields';
import { Note } from '../../ui/text';
import { useTask } from '../../ui/use-task';
import { usePinSteps } from '../lock/pin-screens';
import { NO_PHONE_LOCK } from '../lock/use-confirm';
import { Row } from './row';
import { SubPage } from './sub-page';

type How = 'finger' | 'pin';

const NOT_SAVED = { title: 'Your choice could not be saved.' };

/** One lock at a time. Changing or turning off the lock needs the current fingerprint or PIN first. */
export function AppLockScreen() {
  const { lock = 'off', save } = useSettings();
  const { run, ask, box } = useTask();
  const { step, screen } = usePinSteps();

  const prove = async (title: string) => {
    if (lock === 'pin') return step({ title: 'Enter your PIN' });
    if ((await phoneLock()) !== 'none') return confirmOwner(title);
    ask(NO_PHONE_LOCK);
    return false;
  };
  const start = async (how: How) => {
    if (how === 'pin') {
      if (await step('choose')) save('lock', 'pin');
    } else if ((await phoneLock()) !== 'finger') {
      ask({
        title: 'No fingerprint on this phone',
        note: 'Add one in the settings of your phone, or use a PIN.',
        no: 'OK',
      });
    } else if (await confirmOwner('Use your fingerprint')) save('lock', 'finger');
  };

  // A switch is on only once the choice is saved, so it moves after the fingerprint or PIN.
  const turn = (how: How, on: boolean) =>
    run(async () => {
      if (!on) {
        if (await prove('Turn off app lock')) save('lock', 'off');
      } else if (lock === 'off' || (await prove('Change app lock'))) await start(how);
    }, NOT_SAVED);
  const changePin = () =>
    run(async () => {
      if (await step({ title: 'Enter your current PIN' })) await step('choose');
    }, NOT_SAVED);

  return (
    <SubPage title="App lock">
      <Fields>
        <SwitchField icon="fingerprint" name="Fingerprint" on={lock === 'finger'} onChange={(on) => turn('finger', on)} />
        <SwitchField icon="pin" name="PIN" on={lock === 'pin'} onChange={(on) => turn('pin', on)} />
        {lock === 'pin' && <Row icon="password" title="Change PIN" onPress={changePin} />}
      </Fields>
      <Note>App lock asks for your fingerprint or a PIN when you open Savely.</Note>
      {box}
      {screen}
    </SubPage>
  );
}
