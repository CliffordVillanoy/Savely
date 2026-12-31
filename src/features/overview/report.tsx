import { useRef, type ReactNode } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Sheet, type SheetHandle } from '../../ui/sheet';
import { Txt } from '../../ui/text';
import { useColors } from '../../ui/theme';

export function DetailSheet({ title, onClosed, onBack, children }: { title: string; onBack?: () => void; onClosed: () => void; children: ReactNode }) {
  const sheet = useRef<SheetHandle>(null);
  return (
    <Sheet ref={sheet} title={title} hideCancel onBack={onBack} action="Done" pullContent={false}
      onAction={() => sheet.current?.close()} onClosed={onClosed}>
      <ScrollView key={title} style={{ maxHeight: useWindowDimensions().height * 0.68 }} contentContainerStyle={styles.stack}>
        {children}
      </ScrollView>
    </Sheet>
  );
}

export function Observation({ children }: { children: string }) {
  return (
    <View style={{ backgroundColor: useColors().bg, borderRadius: 12, padding: 12, marginTop: 12 }}>
      <Txt size={14} line={20}>{children}</Txt>
    </View>
  );
}

export const styles = StyleSheet.create({
  stack: { gap: 12 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, borderTopWidth: StyleSheet.hairlineWidth },
  fill: { flex: 1 },
  split: { flexDirection: 'row', gap: 10 },
  link: { paddingVertical: 10, marginVertical: -10, paddingLeft: 12 },
  centered: { textAlign: 'center' },
});
