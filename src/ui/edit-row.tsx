import { StyleSheet, View } from 'react-native';
import { Icon } from './icon';
import type { ICONS } from './icons';
import { Txt } from './text';
import { useColors } from './theme';
import { Touch } from './touch';

type Props = {
  name: string;
  /** Gray text after the name. */
  detail?: string;
  /** A small icon after the name, with what a screen reader says for it. */
  badge?: { icon: keyof typeof ICONS; spoken: string };
  amount: string;
  spoken?: string;
  first: boolean;
  last: boolean;
  onPress?: () => void;
};

/** One saved amount in a list. The first and last row round off the card they form together. */
export function EditRow({ name, detail, badge, amount, spoken, first, last, onPress }: Props) {
  const colors = useColors();
  return (
    <Touch
      role={onPress ? 'button' : undefined}
      disabled={!onPress}
      accessibilityLabel={[onPress ? 'Edit ' + name : name, detail, badge?.spoken, spoken ?? amount].filter(Boolean).join(', ')}
      onPress={onPress}
      style={[styles.row, { backgroundColor: colors.card }, first && styles.first, last && styles.last]}
    >
      {!first && <View style={{ height: 1, backgroundColor: colors.line, opacity: 0.55 }} />}
      <View style={styles.line}>
        <View style={styles.name}>
          <Txt style={styles.text}>
            {name}
            {detail && (
              <Txt size={15} color="label">
                {' · '}
                {detail}
              </Txt>
            )}
          </Txt>
          {badge && <Icon name={badge.icon} size={16} color="label" />}
        </View>
        <Txt>{amount}</Txt>
        {!!onPress && <Icon name="edit" size={16} color="pencil" />}
      </View>
    </Touch>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 16 },
  first: { borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingTop: 5 },
  last: { borderBottomLeftRadius: 20, borderBottomRightRadius: 20, paddingBottom: 5 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11 },
  name: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  text: { flexShrink: 1 },
});
