import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Icon } from '../../ui/icon';
import type { ICONS } from '../../ui/icons';
import { Txt } from '../../ui/text';
import { Touch } from '../../ui/touch';

type RowProps = {
  icon: keyof typeof ICONS;
  title: string;
  detail?: string;
  color?: 'ink' | 'red';
  disabled?: boolean;
  /** The row opens a page of its own. */
  opens?: boolean;
  onPress: () => void;
};

export function Row({ icon, title, detail, color = 'ink', disabled, opens, onPress }: RowProps) {
  const shown = disabled ? 'disabledIcon' : color;
  return (
    <Touch
      role="button"
      accessibilityLabel={detail ? `${title}, ${detail}` : title}
      disabled={disabled}
      onPress={onPress}
      style={styles.row}
    >
      <Icon name={icon} color={shown} />
      <Txt color={shown} style={styles.title}>
        {title}
      </Txt>
      {detail && (
        <Txt size={15} line={20} color={disabled ? 'disabledIcon' : 'label'} accessibilityLiveRegion="polite">
          {detail}
        </Txt>
      )}
      {opens && (
        <View style={styles.arrow}>
          <Icon name="chevron-right" color="label" />
        </View>
      )}
    </Touch>
  );
}

type ChoiceRowProps = { icon: keyof typeof ICONS; title: string; width: number; children: ReactNode };

/** A row with a control on the right, `width` wide. */
export const ChoiceRow = ({ icon, title, width, children }: ChoiceRowProps) => (
  <View style={styles.row}>
    <Icon name={icon} />
    <Txt style={styles.title}>{title}</Txt>
    <View style={{ width }}>{children}</View>
  </View>
);

const styles = StyleSheet.create({
  row: { height: 54, flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { flex: 1 },
  arrow: { marginLeft: -6 },
});
