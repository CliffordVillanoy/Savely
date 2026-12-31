import type { ComponentProps } from 'react';
import { View } from 'react-native';
import { Amount } from './amount';
import { Txt } from './text';
import type { Colors } from './theme';

type Props = ComponentProps<typeof Amount> & { name: string; nameColor?: keyof Colors };

/** A small name with its amount below, filling the width it is given. */
export function Stat({ name, nameColor = 'label', ...amount }: Props) {
  return (
    <View style={{ flex: 1 }}>
      <Txt size={15} line={20} color={nameColor} style={amount.end && { textAlign: 'right' }}>
        {name}
      </Txt>
      <Amount {...amount} />
    </View>
  );
}
