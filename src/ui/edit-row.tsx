import { StyleSheet, View } from 'react-native';
import { Icon } from './icon';
import { Txt } from './text';
import { useColors } from './theme';
import { Touch } from './touch';

type Props = { name: string; amount: string; spoken?: string; first: boolean; last: boolean; onPress: () => void };

/** One saved amount in a list. The first and last row round off the card they form together. */
export function EditRow({ name, amount, spoken, first, last, onPress }: Props) {
  const colors = useColors();
  return (
    <Touch
      role="button"
      accessibilityLabel={`Edit ${name}, ${spoken ?? amount}`}
      onPress={onPress}
      style={[styles.row, { backgroundColor: colors.card }, first && styles.first, last && styles.last]}
    >
      <View style={[styles.line, !first && { borderTopWidth: 1, borderColor: colors.line }]}>
        <Txt style={styles.name}>{name}</Txt>
        <Txt>{amount}</Txt>
        <Icon name="edit" size={16} color="pencil" />
      </View>
    </Touch>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 16 },
  first: { borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingTop: 5 },
  last: { borderBottomLeftRadius: 20, borderBottomRightRadius: 20, paddingBottom: 5 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11 },
  name: { flex: 1 },
});
