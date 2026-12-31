import { StyleSheet, View } from 'react-native';
import { GOAL_ICONS, type GoalIcon } from '../../domain/goal';
import { Icon } from '../../ui/icon';
import { Touch } from '../../ui/touch';
import { useColors } from '../../ui/theme';

export function GoalTile({ icon = 'goal' }: { icon?: GoalIcon }) {
  return (
    <View style={[styles.tile, { backgroundColor: useColors().bg }]}>
      <Icon name={icon} />
    </View>
  );
}

export function IconPicker({ value, onChange }: { value: GoalIcon; onChange: (icon: GoalIcon) => void }) {
  const colors = useColors();
  return (
    <View role="radiogroup" accessibilityLabel="Goal icon" style={[styles.grid, { backgroundColor: colors.card }]}>
      {GOAL_ICONS.map((icon) => (
        <Touch key={icon} role="radio" aria-checked={value === icon} accessibilityLabel={icon + ' icon'}
          onPress={() => onChange(icon)} style={styles.cell}>
          <View style={[styles.circle, { backgroundColor: value === icon ? colors.ink : colors.bg }]}>
            <Icon name={icon} color={value === icon ? 'onInk' : 'ink'} />
          </View>
        </Touch>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', padding: 10, rowGap: 8, borderRadius: 20 },
  cell: { width: '20%', alignItems: 'center' },
  circle: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
