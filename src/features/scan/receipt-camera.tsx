import { CameraView } from 'expo-camera';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { readWords } from '../../data/receipt-reader';
import { amountsOn, frameOnPhoto, wordsIn, type Box, type ReadAmount } from '../../domain/receipt';
import { Txt } from '../../ui/text';
import { Touch } from '../../ui/touch';

export type Receipt = {
  uri: string;
  width: number;
  height: number;
  /** The part of the photo inside the white frame. */
  frame: Box;
  /** Empty when no amount was found. */
  amounts: ReadAmount[];
};

/** Always dark, also when the phone is light. */
export function ReceiptCamera({ onCancel, onRead }: { onCancel: () => void; onRead: (receipt: Receipt | null) => void }) {
  const insets = useSafeAreaInsets();
  const camera = useRef<CameraView>(null);
  const [screen, setScreen] = useState({ width: 0, height: 0 });
  const [ready, setReady] = useState(false);
  const [reading, setReading] = useState(false);

  const bottom = Math.max(36, insets.bottom + 12);
  const top = insets.top + 126;
  const frame = { x: 36, y: top, width: screen.width - 72, height: screen.height - top - bottom - 178 };

  const take = async () => {
    if (reading) return;
    setReading(true);
    try {
      const { uri, width, height } = await camera.current!.takePictureAsync({ quality: 0.9 });
      const seen = frameOnPhoto({ width, height }, screen, frame);
      onRead({ uri, width, height, frame: seen, amounts: amountsOn(wordsIn(seen, await readWords(uri))) });
    } catch {
      onRead(null);
    }
    setReading(false);
  };

  return (
    <View style={styles.screen} onLayout={(e) => setScreen(e.nativeEvent.layout)}>
      <StatusBar style="light" />
      <CameraView ref={camera} style={StyleSheet.absoluteFill} onCameraReady={() => setReady(true)} />
      <View
        pointerEvents="none"
        style={[styles.frame, { left: frame.x, top: frame.y, width: frame.width, height: frame.height }]}
      />
      <Touch role="button" onPress={onCancel} style={[styles.cancel, { top: insets.top + 8 }]}>
        <Txt style={styles.white}>Cancel</Txt>
      </Touch>
      <Txt weight={600} style={[styles.line, styles.white, { top: insets.top + 68 }]}>
        Fit the total inside the frame
      </Txt>
      {reading ? (
        <View accessibilityLiveRegion="polite" style={[styles.reading, { bottom: bottom + 76 }]}>
          <ActivityIndicator color="#ffffff" />
          <Txt weight={600} style={styles.white}>
            Reading the amount…
          </Txt>
        </View>
      ) : (
        <Touch
          role="button"
          accessibilityLabel="Take photo"
          disabled={!ready}
          onPress={take}
          style={[styles.shutter, { bottom: bottom + 52 }]}
        >
          <View style={styles.button} />
        </Touch>
      )}
      <Txt size={13} line={18} style={[styles.line, styles.safe, { bottom }]}>
        Read on your phone, without internet. The photo is deleted right after.
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#17171a', overflow: 'hidden' },
  frame: {
    position: 'absolute',
    borderWidth: 3,
    borderColor: '#ffffff',
    borderRadius: 24,
    boxShadow: '0 0 0 1000px #00000077', // darkens everything around the frame
  },
  white: { color: '#ffffff' },
  cancel: { position: 'absolute', left: 16, height: 44, paddingHorizontal: 8, justifyContent: 'center' },
  line: { position: 'absolute', left: 32, right: 32, textAlign: 'center' },
  safe: { color: '#e5e5ea' },
  shutter: {
    position: 'absolute',
    alignSelf: 'center',
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 4,
    borderColor: '#ffffff',
    backgroundColor: '#17171a',
  },
  button: { position: 'absolute', left: 5, right: 5, top: 5, bottom: 5, borderRadius: 33, backgroundColor: '#ffffff' },
  reading: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
});
