import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { addMonths, FIRST_MONTH, LAST_MONTH, monthName } from '../../domain/date';
import { useWallet } from '../../state/wallet';
import { IconButton } from '../../ui/controls';
import { Icon } from '../../ui/icon';
import { Txt } from '../../ui/text';
import { Touch } from '../../ui/touch';
import { MonthSheet } from './month-sheet';

export function MonthBar({ yearly = false }: { yearly?: boolean } = {}) {
  const { month, setMonth } = useWallet();
  const [choosing, setChoosing] = useState(false);
  const step = yearly ? 12 : 1;
  const unit = yearly ? 'year' : 'month';
  const title = yearly ? month.slice(0, 4) : monthName(month);
  return (
    <View style={styles.bar}>
      <IconButton
        icon="chevron-left"
        label={`Previous ${unit}`}
        disabled={month.startsWith(FIRST_MONTH.slice(0, yearly ? 4 : 7))}
        onPress={() => setMonth(addMonths(month, -step))}
      />
      <Touch
        role="button"
        accessibilityLabel={title}
        accessibilityHint={`Opens the ${unit} wheel`}
        onPress={() => setChoosing(true)}
        style={styles.name}
      >
        <Txt numberOfLines={1} adjustsFontSizeToFit allowFontScaling style={{flexShrink:1}} size={20} line={25} weight={600} accessibilityLiveRegion="polite">
          {title}
        </Txt>
        <Icon name="expand-more" size={20} color="label" />
      </Touch>
      <IconButton
        icon="chevron-right"
        label={`Next ${unit}`}
        disabled={month.startsWith(LAST_MONTH.slice(0, yearly ? 4 : 7))}
        onPress={() => setMonth(addMonths(month, step))}
      />
      {choosing && <MonthSheet yearly={yearly} onClosed={() => setChoosing(false)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'center', height: 44 },
  name: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2 },
});
