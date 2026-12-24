import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Image, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatPeso } from '../../domain/money';
import { Amount } from '../../ui/amount';
import { WideButton } from '../../ui/controls';
import { tick } from '../../ui/haptics';
import { Txt } from '../../ui/text';
import { useColors } from '../../ui/theme';
import { Touch } from '../../ui/touch';
import type { Receipt } from './receipt-camera';

type Props = { receipt: Receipt; onRetake: () => void; onUse: (cents: number) => void };

/** Shows which number was read, and lets the user pick another one. */
export function CheckAmount({ receipt, onRetake, onUse }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { amounts } = receipt;
  const [picked, setPicked] = useState(amounts[0]);

  return (
    <View
      style={[
        styles.screen,
        { backgroundColor: colors.bg, paddingTop: insets.top, paddingBottom: Math.max(34, insets.bottom + 12) },
      ]}
    >
      <StatusBar style="auto" />
      <View style={styles.top}>
        <View style={styles.side}>
          <Touch role="button" onPress={onRetake} style={styles.retake}>
            <Txt>Retake</Txt>
          </Touch>
        </View>
        <Txt weight={600} role="heading">
          Check the amount
        </Txt>
        <View style={styles.side} />
      </View>
      <ScrollView style={styles.fill} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Photo receipt={receipt} marked={picked} />
        <Amount text={formatPeso(picked.cents)} size={56} line={68} center style={styles.amount} />
        {amounts.length > 1 && (
          <>
            <Txt size={15} line={20} color="label" style={styles.centered}>
              Not right? Pick another number.
            </Txt>
            <View role="radiogroup" accessibilityLabel="Numbers on the receipt" style={styles.numbers}>
              {amounts.map((one) => {
                const on = one === picked;
                return (
                  <Touch
                    key={one.cents}
                    role="radio"
                    aria-checked={on}
                    onPress={() => {
                      if (!on) tick();
                      setPicked(one);
                    }}
                    style={[styles.number, { backgroundColor: on ? colors.ink : colors.card }]}
                  >
                    <Txt weight={on ? 600 : 500} color={on ? 'onInk' : 'ink'}>
                      {formatPeso(one.cents)}
                    </Txt>
                  </Touch>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>
      <WideButton title={`Use ${formatPeso(picked.cents)}`} onPress={() => onUse(picked.cents)} />
    </View>
  );
}

/** The part of the photo that was in the frame, moved so that the marked number is in sight. */
function Photo({ receipt: { uri, width, height, frame }, marked }: { receipt: Receipt; marked: Receipt['amounts'][number] }) {
  const [room, setRoom] = useState(0);
  const tall = Math.min(284, useWindowDimensions().height - 440); // a short phone still shows the numbers
  const scale = room / frame.width;
  const middle = tall / 2 - (marked.y + marked.height / 2) * scale;
  const top = Math.min(0, Math.max(tall - height * scale, middle));
  return (
    <View style={[styles.photo, { height: tall }]} onLayout={(e) => setRoom(e.nativeEvent.layout.width)}>
      {room > 0 && (
        <View style={{ position: 'absolute', left: -frame.x * scale, top, width: width * scale, height: height * scale }}>
          <Image source={{ uri }} style={StyleSheet.absoluteFill} accessibilityLabel="Photo of the receipt" />
          <View
            style={[
              styles.mark,
              {
                left: marked.x * scale - 5,
                top: marked.y * scale - 3,
                width: marked.width * scale + 10,
                height: marked.height * scale + 6,
              },
            ]}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 16, gap: 12 },
  top: { flexDirection: 'row', alignItems: 'center', height: 64 },
  side: { flex: 1, alignItems: 'flex-start' },
  retake: { height: 44, paddingHorizontal: 8, justifyContent: 'center' },
  fill: { flex: 1 },
  content: { gap: 12 },
  photo: { borderRadius: 20, overflow: 'hidden', backgroundColor: '#35281b' },
  mark: {
    position: 'absolute',
    borderRadius: 5,
    borderWidth: 2,
    borderColor: '#f2b705',
    backgroundColor: '#ffe07a',
    mixBlendMode: 'multiply', // the number stays readable below the yellow
  },
  amount: { marginTop: 14 },
  centered: { textAlign: 'center' },
  numbers: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 6 },
  number: { height: 44, borderRadius: 22, paddingHorizontal: 16, justifyContent: 'center' },
});
