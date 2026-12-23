import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { addMonths, FIRST_MONTH, LAST_MONTH, monthName } from '../../domain/date';
import { useWallet } from '../../state/wallet';
import { IconButton } from '../../ui/controls';
import { Icon } from '../../ui/icon';
import { Txt } from '../../ui/text';
import { Touch } from '../../ui/touch';
import { MonthSheet } from './month-sheet';

export function MonthBar() {
  const { month, setMonth } = useWallet();
  const [choosing, setChoosing] = useState(false);
  return (
    <View style={styles.bar}>
      <IconButton
        icon="chevron-left"
        label="Previous month"
        disabled={month === FIRST_MONTH}
        onPress={() => setMonth(addMonths(month, -1))}
      />
      <Touch
        role="button"
        accessibilityLabel={monthName(month)}
        accessibilityHint="Opens the month wheel"
        onPress={() => setChoosing(true)}
        style={styles.name}
      >
        <Txt size={20} line={25} weight={600} accessibilityLiveRegion="polite">
          {monthName(month)}
        </Txt>
        <Icon name="expand-more" size={20} color="label" />
      </Touch>
      <IconButton
        icon="chevron-right"
        label="Next month"
        disabled={month === LAST_MONTH}
        onPress={() => setMonth(addMonths(month, 1))}
      />
      {choosing && <MonthSheet onClosed={() => setChoosing(false)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'center', height: 44 },
  name: { minWidth: 204, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2 },
});
