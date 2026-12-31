import { useEffect, useState } from 'react';
import { Alert, AppState, Image, Linking, ScrollView, useColorScheme, View } from 'react-native';
import { askToNotify, mayNotify } from '../../data/notifications';
import { dueReminders, offsets, timing, type Offset } from '../../domain/dues';
import { useSettings } from '../../state/settings';
import { useWallet } from '../../state/wallet';
import { Card, Pill } from '../../ui/controls';
import { SwitchField } from '../../ui/fields';
import { Icon } from '../../ui/icon';
import { TitleBar } from '../../ui/screen';
import { useTabBarSpace } from '../../ui/tab-bar';
import { Note, Txt } from '../../ui/text';
import { Touch } from '../../ui/touch';
import { styles } from '../overview/report';

export function useTiming() {
  const { dueAlerts = '[1]', duesEnabled } = useSettings();
  return { defaults: JSON.parse(dueAlerts) as Offset[], enabled: duesEnabled === 'on' };
}

export function Options({ value, change }: { value: Offset[]; change: (days: Offset[]) => void }) {
  return <Card style={{ paddingVertical: 0 }}>
    {offsets.map(day => (
      <Touch key={day} role="checkbox" aria-checked={value.includes(day)}
        onPress={() => change(value.includes(day) ? value.filter(d => d !== day) : [...value, day])}
        style={[styles.line, { minHeight: 48 }]}>
        <Txt style={styles.fill}>{timing([day])}</Txt>
        {value.includes(day) && <Icon name="check" color="goal" />}
      </Touch>
    ))}
  </Card>;
}

export function ReminderRow({ value, onPress }: { value?: Offset[]; onPress: () => void }) {
  const { enabled, defaults } = useTiming();
  return <Touch role="button" onPress={onPress} style={[styles.line, { minHeight: 52 }]}>
    <Txt>Remind me</Txt>
    <Txt size={15} color="label" style={{ flex: 1, textAlign: 'right' }}>{enabled ? timing(value ?? defaults) : 'Off'}</Txt>
    <Icon name="chevron-right" color="label" size={14} />
  </Touch>;
}

export function Reminders({ back }: { back: () => void }) {
  const { defaults, enabled } = useTiming();
  const { save, lock = 'off' } = useSettings();
  const { plans, hidden } = useWallet();
  const [blocked, setBlocked] = useState(false);
  const [preview, setPreview] = useState(false);
  const dark = useColorScheme() === 'dark';
  useEffect(() => {
    const check = () => mayNotify().then(ok => setBlocked(!ok && enabled)).catch(() => setBlocked(true));
    void check();
    const listener = AppState.addEventListener('change', state => { if (state === 'active') void check(); });
    return () => listener.remove();
  }, [enabled]);
  async function toggle(on: boolean) {
    try {
      if (on && !(await mayNotify()) && !(await askToNotify())) return setBlocked(true);
      setBlocked(false);
      save('duesEnabled', on ? 'on' : 'off');
    } catch { Alert.alert('Could not update reminders.'); }
  }
  const examples = preview ? dueReminders(plans, defaults, hidden || lock !== 'off', new Date()).slice(0, 3) : [];
  return <>
    <TitleBar title={preview ? 'Notification preview' : 'Reminders'} size={22} back="Back" onBack={() => preview ? setPreview(false) : back()} />
    <ScrollView contentContainerStyle={[styles.stack, { paddingBottom: useTabBarSpace() }]}>
      {preview ? (
        examples.length ? examples.map(({ title, body }, i) => (
          <Card key={i} style={styles.line}>
            <Image source={dark ? require('../../../docs/design/app-icon/foreground-dark.png') : require('../../../docs/design/app-icon/foreground.png')}
              style={{ width: 43, height: 43, transform: [{ scale: 1.7 }] }} />
            <View style={styles.fill}>
              <Txt size={18} weight={700}>{title}</Txt>
              <Txt size={15}>{body}</Txt>
            </View>
            <Txt size={12} color="label">8:00 AM</Txt>
          </Card>
        )) : <Txt color="label">No reminders scheduled in the next 60 days.</Txt>
      ) : <>
        <Card style={{ paddingVertical: 0 }}><SwitchField name="Dues reminders" on={enabled} onChange={toggle} /></Card>
        <Note>Get notified before your bills and installments are due.</Note>
        {blocked ? (
          <Card style={styles.stack}>
            <Txt weight={600}>Notifications are off</Txt>
            <Txt color="label">Allow Savely to send notifications in your phone settings.</Txt>
            <Pill title="Open phone settings" onPress={() => Linking.openSettings()} />
          </Card>
        ) : enabled && <>
          <Txt weight={600}>Remind me</Txt>
          <Options value={defaults} change={days => days.length ? save('dueAlerts', JSON.stringify(days)) : void toggle(false)} />
          <Note>Choose one or more. Reminders arrive around 8:00 AM and stop when you mark a payment as paid.</Note>
          <Touch role="button" onPress={() => setPreview(true)}>
            <Card style={styles.line}><Txt style={styles.fill}>Notification preview</Txt><Icon name="chevron-right" size={16} /></Card>
          </Touch>
          <Note>When amounts are hidden or App lock is on, reminders hide names and amounts.</Note>
        </>}
      </>}
    </ScrollView>
  </>;
}
