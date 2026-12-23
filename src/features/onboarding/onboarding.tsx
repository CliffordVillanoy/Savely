import { useState, type ReactNode } from 'react';
import { Image, StyleSheet, useWindowDimensions, View, type ImageSourcePropType } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { useSettings } from '../../state/settings';
import { Txt } from '../../ui/text';
import { SETTLE, SLIDE, useColors } from '../../ui/theme';
import { Touch } from '../../ui/touch';

const PAGES = [
  { title: 'See where your\nmoney goes', picture: require('../../../docs/design/onboarding/1-wallet.webp') },
  { title: 'Save for what\nyou want', picture: require('../../../docs/design/onboarding/2-target.webp') },
  { title: 'Private\nand offline', picture: require('../../../docs/design/onboarding/3-phone.webp') },
];
const LAST = PAGES.length - 1;
const MOVE = { duration: 400, easing: SLIDE };

/** Covers the app with the welcome pages until the user has gone through them once. */
export function Onboarding({ children }: { children: ReactNode }) {
  const { welcomed } = useSettings();
  const [covered, setCovered] = useState(!welcomed);
  return (
    <View style={styles.fill}>
      <View style={styles.fill} aria-hidden={covered && !welcomed}>
        {children}
      </View>
      {covered && <WelcomePages onGone={() => setCovered(false)} />}
    </View>
  );
}

function WelcomePages({ onGone }: { onGone: () => void }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { saveWelcomed } = useSettings();
  const [page, setPage] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const pagesX = useSharedValue(0);
  const allX = useSharedValue(0);

  const show = (next: number) => {
    setPage(next);
    pagesX.set(withTiming(-next * width, MOVE));
  };
  const start = () => {
    setLeaving(true);
    try {
      saveWelcomed();
    } catch {
      // The user still gets in. The pages only show once more next time.
    }
    allX.set(withTiming(-width, MOVE, () => scheduleOnRN(onGone)));
  };

  const swipe = usePanGesture({
    enabled: !leaving,
    activeOffsetX: [-10, 10],
    onUpdate: (e) => {
      const past = (page === 0 && e.translationX > 0) || (page === LAST && e.translationX < 0);
      pagesX.set(-page * width + e.translationX * (past ? 0.2 : 1)); // resists where there is no page
    },
    onDeactivate: (e) => {
      const step = Math.abs(e.translationX) > 60 ? -Math.sign(e.translationX) : 0;
      scheduleOnRN(show, Math.max(0, Math.min(LAST, page + step)));
    },
  });

  const all = useAnimatedStyle(() => ({ transform: [{ translateX: allX.get() }] }));
  const row = useAnimatedStyle(() => ({ transform: [{ translateX: pagesX.get() }] }));
  const filled = useAnimatedStyle(() => ({ width: withTiming(`${((page + 1) / PAGES.length) * 100}%`, MOVE) }));

  return (
    <Animated.View
      pointerEvents={leaving ? 'none' : 'auto'}
      aria-hidden={leaving}
      style={[
        StyleSheet.absoluteFill,
        { backgroundColor: colors.bg, paddingTop: insets.top, paddingBottom: Math.max(34, insets.bottom + 12) },
        all,
      ]}
    >
      <View
        accessible
        role="img"
        accessibilityLabel={`Step ${page + 1} of ${PAGES.length}`}
        accessibilityLiveRegion="polite"
        style={[styles.bar, { backgroundColor: colors.stepTrack }]}
      >
        <Animated.View style={[styles.filled, { backgroundColor: colors.ink }, filled]} />
      </View>
      {/* The swipe area stays in place. Moving with the pages, it would leave the screen. */}
      <GestureDetector gesture={swipe}>
        <View style={styles.fill}>
          <Animated.View style={[styles.pages, row]}>
            {PAGES.map(({ title, picture }, i) => (
              <View key={title} aria-hidden={i !== page} style={[styles.page, { width }]}>
                <Picture source={picture} here={i === page} />
                <Txt size={32} line={38} weight={700} role="heading" style={styles.title}>
                  {title}
                </Txt>
              </View>
            ))}
          </Animated.View>
        </View>
      </GestureDetector>
      <Touch
        role="button"
        onPress={() => (page < LAST ? show(page + 1) : start())}
        style={[styles.button, { backgroundColor: colors.ink }]}
      >
        <Txt weight={600} color="onInk">
          Get started
        </Txt>
      </Touch>
    </Animated.View>
  );
}

/** Grows into view when its page opens. */
function Picture({ source, here }: { source: ImageSourcePropType; here: boolean }) {
  const grow = useAnimatedStyle(() => ({
    opacity: withDelay(100, withTiming(here ? 1 : 0, { duration: 400 })),
    transform: [{ scale: withDelay(100, withTiming(here ? 1 : 0.8, { duration: 500, easing: SETTLE })) }],
  }));
  return (
    <View style={styles.art} aria-hidden>
      <Animated.View style={[styles.picture, grow]}>
        <Image source={source} resizeMode="contain" fadeDuration={0} style={styles.image} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bar: { height: 4, borderRadius: 2, marginTop: 16, marginHorizontal: 24, marginBottom: 20, overflow: 'hidden' },
  filled: { height: 4, borderRadius: 2 },
  pages: { flex: 1, flexDirection: 'row' },
  page: { paddingHorizontal: 24 },
  art: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  picture: { width: 290, height: 290, maxWidth: '100%', maxHeight: '100%' },
  image: { width: '100%', height: '100%' },
  title: { height: 116, textAlign: 'center', letterSpacing: -0.7 },
  button: { height: 52, borderRadius: 26, marginHorizontal: 24, alignItems: 'center', justifyContent: 'center' },
});
