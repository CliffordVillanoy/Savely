import { Pressable, StyleSheet, View } from 'react-native';
import { BACKSPACE } from '../domain/amount-input';
import { Icon } from './icon';
import { useKeyboardOpen } from './sheet';
import { Txt } from './text';
import { useColors } from './theme';

const ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['.', '0', BACKSPACE],
];

/** Makes room for the phone's keyboard while a text field is in use. */
export function NumberPad({ onKey }: { onKey: (key: string) => void }) {
  const colors = useColors();
  if (useKeyboardOpen()) return null;
  return (
    <View style={styles.pad}>
      {ROWS.map((row) => (
        <View key={row[0]} style={styles.row}>
          {row.map((key) => (
            <Pressable
              key={key}
              role="button"
              accessibilityLabel={key === BACKSPACE ? 'Delete' : key === '.' ? 'Point' : key}
              onPress={() => onKey(key)}
              style={({ pressed }) => [styles.key, pressed && { backgroundColor: colors.track }]}
            >
              {key === BACKSPACE ? (
                <Icon name="backspace" size={32} />
              ) : (
                <Txt size={28} line={34} weight={500}>
                  {key}
                </Txt>
              )}
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  // 58 per key, and less only when a short phone has no room for it.
  pad: { height: 244, flexShrink: 1, gap: 4 },
  row: { flex: 1, flexDirection: 'row', gap: 4 },
  key: { flex: 1, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
