import { Modal, StyleSheet, View } from 'react-native';
import Animated, { Keyframe } from 'react-native-reanimated';
import { Txt } from '../../ui/text';
import { useColors } from '../../ui/theme';
import { Touch } from '../../ui/touch';

const POP = new Keyframe({
  0: { opacity: 0, transform: [{ scale: 1.1 }] },
  100: { opacity: 1, transform: [{ scale: 1 }] },
}).duration(200);

/** A window of its own, so the back button closes only this. A tap beside it does nothing. */
export function WrongPin({ onReset, onRetry }: { onReset: () => void; onRetry: () => void }) {
  const colors = useColors();
  return (
    <Modal transparent statusBarTranslucent navigationBarTranslucent onRequestClose={onRetry}>
      <View style={styles.dim}>
        <Animated.View
          role="alertdialog"
          accessibilityViewIsModal
          entering={POP}
          style={[styles.box, { backgroundColor: colors.card }]}
        >
          <Txt weight={600} style={styles.centered}>
            You entered an incorrect PIN.
          </Txt>
          <Txt size={15} line={20} color="label" textBreakStrategy="balanced" style={[styles.centered, styles.note]}>
            For safety, please enter the correct PIN.
          </Txt>
          <View style={styles.buttons}>
            <Touch role="button" onPress={onReset} style={[styles.button, { backgroundColor: colors.ink }]}>
              <Txt weight={600} color="onInk">
                Reset PIN
              </Txt>
            </Touch>
            <Touch role="button" onPress={onRetry} style={[styles.button, { backgroundColor: colors.questionButton }]}>
              <Txt weight={600}>Retry</Txt>
            </Touch>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  dim: { flex: 1, justifyContent: 'center', paddingHorizontal: 36, backgroundColor: '#00000059' },
  box: { borderRadius: 28, paddingTop: 24, paddingHorizontal: 16, paddingBottom: 16 },
  centered: { textAlign: 'center' },
  note: { marginTop: 6, marginBottom: 20 },
  buttons: { flexDirection: 'row', gap: 10 },
  button: { flex: 1, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});
