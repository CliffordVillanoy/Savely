import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton } from './controls';
import { Txt } from './text';
import { useColors, type Colors } from './theme';

/** A page below the status bar, with the standard side margins and gaps. */
export function Screen({ children }: { children: ReactNode }) {
  return (
    <View style={[styles.screen, { backgroundColor: useColors().bg, paddingTop: useSafeAreaInsets().top }]}>
      {children}
    </View>
  );
}

type TitleBarProps = { title: string; color?: keyof Colors; back: string; onBack: () => void; right?: ReactNode; size?: number };

/** The top of a screen that slid in: back, a centered title, and room for one button. */
export function TitleBar({ title, color, back, onBack, right, size = 28 }: TitleBarProps) {
  return (
    <View style={styles.bar}>
      <IconButton icon="back" size={18} label={back} onPress={onBack} />
      <Txt size={size} line={size + 6} weight={700} color={color} role="heading" numberOfLines={1} style={styles.title}>
        {title}
      </Txt>
      <View style={styles.right}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 16, gap: 12 },
  bar: { height: 56, paddingHorizontal: 6, flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1, textAlign: 'center', letterSpacing: -0.6 },
  right: { width: 44 },
});
