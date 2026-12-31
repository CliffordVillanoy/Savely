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

type Props = { compact?: boolean; onKey: (key: string) => void; noPoint?: boolean; noDelete?: boolean; disabled?: boolean };

/** Makes room for the phone's keyboard while a text field is in use. */
export function NumberPad({ compact, onKey, noPoint, noDelete, disabled }: Props) {
  const colors = useColors();
  if (useKeyboardOpen()) return null;
  return (
    <View style={[styles.pad, compact && { height: 212 }, disabled && styles.waiting]}>
      {ROWS.map((row) => (
        <View key={row[0]} style={styles.row}>
          {row.map((key) =>
            (noPoint && key === '.') || (noDelete && key === BACKSPACE) ? (
              <View key={key} style={styles.key} />
            ) : (
              <Pressable
                key={key}
                disabled={disabled}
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
            ),
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  // 58 per key, and less only when a short phone has no room for it.
  pad: { height: 244, flexShrink: 1, gap: 4 },
  waiting: { opacity: 0.35 },
  row: { flex: 1, flexDirection: 'row', gap: 4 },
  key: { flex: 1, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
