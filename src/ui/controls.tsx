import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { tick } from './haptics';
import { Icon } from './icon';
import type { ICONS } from './icons';
import { Txt } from './text';
import { useColors, type Colors } from './theme';
import { Touch } from './touch';

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, { backgroundColor: useColors().card }, style]}>{children}</View>;
}

type PillProps = { title: string; label?: string; padding?: number; disabled?: boolean; onPress: () => void };

export function Pill({ title, label, padding = 22, disabled, onPress }: PillProps) {
  const colors = useColors();
  return (
    <Touch
      role="button"
      accessibilityLabel={label ?? title}
      disabled={disabled}
      onPress={onPress}
      style={[styles.pill, { paddingHorizontal: padding, backgroundColor: disabled ? colors.disabled : colors.ink }]}
    >
      <Txt weight={600} color={disabled ? 'onDisabled' : 'onInk'}>
        {title}
      </Txt>
    </Touch>
  );
}

/** The black button that fills the width. */
export function WideButton({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Touch role="button" onPress={onPress} style={[styles.wide, { backgroundColor: useColors().ink }]}>
      <Txt weight={600} color="onInk">
        {title}
      </Txt>
    </Touch>
  );
}

type IconButtonProps = {
  icon: keyof typeof ICONS;
  label: string;
  size?: number;
  color?: keyof Colors;
  disabled?: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
};

export function IconButton({ icon, label, size, color, disabled, onPress, style }: IconButtonProps) {
  return (
    <Touch
      role="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={[styles.iconButton, style]}
    >
      <Icon name={icon} size={size} color={disabled ? 'disabledIcon' : color} />
    </Touch>
  );
}

/** Only the picture of a switch. The row around it takes the tap. */
export function Switch({ on }: { on: boolean }) {
  const colors = useColors();
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: withTiming(on ? 20 : 0, { duration: 200 }) }] }));
  return (
    <View style={[styles.switch, { backgroundColor: on ? colors.ink : colors.track }]}>
      <Animated.View style={[styles.thumb, { backgroundColor: on ? colors.onInk : '#ffffff' }, slide]} />
    </View>
  );
}

type SegmentedProps<T extends string> = {
  label: string;
  options: readonly { value: T; title: string; flex?: number }[];
  value: T;
  onChange: (value: T) => void;
  /** Fits in a row of a card. */
  small?: boolean;
};

export function Segmented<T extends string>({ label, options, value, onChange, small }: SegmentedProps<T>) {
  const colors = useColors();
  return (
    <View role="radiogroup" accessibilityLabel={label} style={[styles.segments, { backgroundColor: colors.track }]}>
      {options.map((option) => {
        const picked = option.value === value;
        return (
          <Touch
            key={option.value}
            role="radio"
            aria-checked={picked}
            onPress={() => {
              if (!picked) tick();
              onChange(option.value);
            }}
            hitSlop={small ? { top: 9, bottom: 9 } : { top: 3, bottom: 3 }}
            style={[
              styles.segment,
              option.flex ? {flex:option.flex} : undefined,
              small && styles.small,
              picked && { ...styles.picked, backgroundColor: colors.picked },
            ]}
          >
            <Txt size={15} line={20} weight={picked ? 600 : 500} numberOfLines={1} adjustsFontSizeToFit>
              {option.title}
            </Txt>
          </Touch>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, padding: 16 },
  pill: { height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  wide: { height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  switch: { width: 51, height: 31, borderRadius: 16, padding: 2 },
  thumb: { width: 27, height: 27, borderRadius: 14, boxShadow: '0 1px 4px #00000033' },
  segments: { flexDirection: 'row', borderRadius: 23, padding: 3 },
  segment: { flex: 1, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  small: { height: 32 },
  picked: { boxShadow: '0 1px 4px #0000001f' },
});
