import { allowScreenCaptureAsync, preventScreenCaptureAsync } from 'expo-screen-capture';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, BackHandler, Modal, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isOutside } from '../../data/outside';
import { awayTooLong } from '../../domain/pin';
import { useSettings } from '../../state/settings';
import { WideButton } from '../../ui/controls';
import { Mark } from '../../ui/mark';
import { useColors } from '../../ui/theme';
import { EnterPin } from './pin-screens';
import { useConfirm } from './use-confirm';

/** Covers the app until the user shows who they are: at every start, and after a minute away. */
export function AppLock({ children }: { children: ReactNode }) {
  const colors = useColors();
  const { lock = 'off' } = useSettings();
  const on = lock !== 'off';
  // "covered" hides the amounts while the app is in the background. It needs no unlocking.
  const [state, setState] = useState<'open' | 'covered' | 'locked'>(on ? 'locked' : 'open');
  const [started, setStarted] = useState(!on); // nothing is drawn behind the first lock screen
  const [shown, setShown] = useState(false);
  const leftAt = useRef<number | null>(null);

  // Android then also hides Savely in the list of recent apps.
  useEffect(() => {
    if (!on) return;
    preventScreenCaptureAsync('lock').catch(() => {});
    return () => {
      allowScreenCaptureAsync('lock').catch(() => {});
    };
  }, [on]);

  useEffect(() => {
    if (!on) return;
    const change = AppState.addEventListener('change', (next) => {
      if (next === 'background' && !isOutside()) {
        leftAt.current = Date.now();
        setState((now) => (now === 'open' ? 'covered' : now));
      } else if (next === 'active' && leftAt.current !== null) {
        const long = awayTooLong(leftAt.current, Date.now());
        leftAt.current = null;
        setState((now) => (long || now === 'locked' ? 'locked' : 'open'));
      }
    });
    return () => change.remove();
  }, [on]);

  const open = () => {
    setStarted(true);
    setShown(false);
    setState('open');
  };

  return (
    <View style={[styles.fill, { backgroundColor: colors.bg }]}>
      {started && children}
      {state !== 'open' && (
        // A window of its own, so it also covers an open sheet.
        <Modal
          statusBarTranslucent
          navigationBarTranslucent
          onShow={() => setShown(true)}
          onRequestClose={() => BackHandler.exitApp()}
        >
          {state === 'locked' && lock === 'pin' ? (
            <EnterPin title="Enter your PIN" gate canForget onDone={open} onReset={open} />
          ) : (
            <View style={[styles.finger, { backgroundColor: colors.bg }]}>
              <Mark size={288} />
              {state === 'locked' && shown && <FingerLock onOpen={open} />}
            </View>
          )}
        </Modal>
      )}
    </View>
  );
}

function FingerLock({ onOpen }: { onOpen: () => void }) {
  const insets = useSafeAreaInsets();
  const { confirm, question } = useConfirm('Unlock Savely', onOpen);
  const first = useRef(confirm);
  useEffect(() => {
    if (AppState.currentState === 'active') first.current(); // Android refuses the window while the screen is off
  }, []);
  return (
    <>
      <View style={[styles.button, { bottom: Math.max(34, insets.bottom + 12) }]}>
        <WideButton title="Unlock" onPress={confirm} />
      </View>
      {question}
    </>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  finger: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  button: { position: 'absolute', left: 24, right: 24 },
});
