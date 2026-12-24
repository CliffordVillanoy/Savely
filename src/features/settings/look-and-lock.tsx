import { useColorScheme } from 'react-native';
import { confirmOwner, phoneLock } from '../../data/phone-lock';
import { useSettings } from '../../state/settings';
import { Segmented } from '../../ui/controls';
import { Fields, SwitchField } from '../../ui/fields';
import { useTask } from '../../ui/use-task';
import { usePinSteps } from '../lock/pin-screens';
import { NO_PHONE_LOCK } from '../lock/use-confirm';
import { ChoiceRow, Row } from './row';

const LOOKS = [
  { value: 'light', title: 'Light' },
  { value: 'dark', title: 'Dark' },
] as const;
const LOCKS = [
  { value: 'finger', title: 'Fingerprint', flex: 1.75 },
  { value: 'pin', title: 'PIN' },
] as const;
type How = (typeof LOCKS)[number]['value'];

const NOT_SAVED = { title: 'Your choice could not be saved.' };

/** Light or dark, and app lock. Every change of the lock needs the current fingerprint or PIN first. */
export function LookAndLock() {
  const look = useColorScheme() === 'dark' ? 'dark' : 'light';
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

  const turnOn = () =>
    ask({
      title: 'How do you want to open Savely?',
      yes: 'Fingerprint',
      onYes: () => run(() => start('finger'), NOT_SAVED),
      alt: 'PIN',
      onAlt: () => run(() => start('pin'), NOT_SAVED),
      no: 'Cancel',
      calm: true,
      redNo: true,
    });
  const turnOff = () =>
    run(async () => {
      if (await prove('Turn off app lock')) save('lock', 'off');
    }, NOT_SAVED);
  const change = (how: How) =>
    run(async () => {
      if (how !== lock && (await prove('Change app lock'))) await start(how);
    }, NOT_SAVED);
  const changePin = () =>
    run(async () => {
      if (await step({ title: 'Enter your current PIN' })) await step('choose');
    }, NOT_SAVED);

  return (
    <>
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
        <SwitchField icon="lock" name="App lock" on={lock !== 'off'} onChange={(on) => (on ? turnOn() : turnOff())} />
        {lock !== 'off' && (
          <ChoiceRow icon="key" title="Open with" width={178}>
            <Segmented small label="Open with" options={LOCKS} value={lock} onChange={change} />
          </ChoiceRow>
        )}
        {lock === 'pin' && <Row icon="password" title="Change PIN" onPress={changePin} />}
      </Fields>
      {box}
      {screen}
    </>
  );
}
