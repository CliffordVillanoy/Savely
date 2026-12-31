import { BlurTargetView, BlurView } from 'expo-blur';
import { useRef, useState, type ComponentProps, type ComponentRef, type ReactNode } from 'react';
import { Tabs } from 'expo-router/js-tabs';
import { PixelRatio, Platform, StyleSheet, useColorScheme, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useWallet } from '../state/wallet';
import { tick } from './haptics';
import { Icon } from './icon';
import type { ICONS } from './icons';
import { Txt } from './text';
import { useColors } from './theme';
import { Touch } from './touch';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const HEIGHT = 64;
const useBottom = () => Math.max(24, useSafeAreaInsets().bottom + 8);

/** Room to leave under a screen's content, so the floating bar never covers it. */
export const useTabBarSpace = () => useBottom() + HEIGHT + 22 + (useWallet().notice ? 82 : 0);

export const TABS: Record<string, { title: string; icon: keyof typeof ICONS }> = {
  '(wallet)': { title: 'Wallet', icon: 'wallet' },
  goal: { title: 'Goal', icon: 'goal' },
  dues: { title: 'Dues', icon: 'dues' },
  overview: { title: 'Insights', icon: 'overview' },
  settings: { title: 'Settings', icon: 'settings' },
};

/** Before Android 12 blurring is slow, so the bar is nearly solid there. */
const CAN_BLUR = Platform.OS !== 'android' || Platform.Version >= 31;

// The bar brings its own color, so a low intensity keeps the tint that expo-blur adds almost invisible.
const INTENSITY = 10;
// Gives the approved blur of 20 dp. Android's blur works in pixels: 4 × intensity ÷ factor, of which 0.58 counts.
const REDUCTION = (INTENSITY * 4 * 0.58) / (20 * PixelRatio.get());

/** Wraps a tab's screen and blurs the part of it that is behind the tab bar. */
export function BlurredUnderTabBar({ children }: { children: ReactNode }) {
  const screen = useRef<ComponentRef<typeof View>>(null);
  const bottom = useBottom();
  const dark = useColorScheme() === 'dark';
  // expo-blur applies its strength only when the method is set after the target, so it waits for the first layout.
  const [ready, setReady] = useState(false);
  if (!CAN_BLUR) return children;
  return (
    <>
      <BlurTargetView ref={screen} style={styles.screen}>
        {children}
      </BlurTargetView>
      <BlurView
        blurTarget={screen}
        blurMethod={ready ? 'dimezisBlurViewSdk31Plus' : 'none'}
        intensity={INTENSITY}
        blurReductionFactor={REDUCTION}
        tint={dark ? 'dark' : 'default'}
        pointerEvents="none"
        onLayout={() => setReady(true)}
        style={[styles.place, styles.blur, { bottom }]}
      />
    </>
  );
}

export function TabBar({ state, emitter, navigateToTab }: TabBarProps) {
  const colors = useColors();
  const { notice, undo } = useWallet();
  const bottom = useBottom();
  return <>
    {notice && <View style={{ position: 'absolute', bottom: bottom + HEIGHT + 8, left:16, right:16,
      backgroundColor:colors.ink, borderRadius:16, paddingHorizontal:16, minHeight:52, flexDirection:'row', alignItems:'center', gap:12 }}>
      <Txt color="onInk" weight={500} size={15} numberOfLines={3} style={{ flex:1 }}>{notice.message}</Txt>
      {notice.action && <Touch role="button" onPress={undo} style={{ minHeight:48, minWidth:48, justifyContent:'center' }}>
        <Txt weight={700} color="onInk">Undo</Txt>
      </Touch>}
    </View>}
    <View
      role="tablist"
      style={[
        styles.place,
        styles.bar,
        { bottom, backgroundColor: CAN_BLUR ? colors.tabBar : colors.tabBarSolid, borderColor: colors.tabEdge },
      ]}
    >
      {state.routes.map((route, i) => {
        const tab = TABS[route.name];
        if (!tab) return null;
        const picked = state.index === i;
        return (
          <Touch
            key={route.key}
            role="tab"
            aria-selected={picked}
            accessibilityLabel={tab.title}
            onPress={() => {
              const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (picked || event.defaultPrevented) return;
              tick();
              navigateToTab(route.key);
            }}
            style={[styles.tab, picked && { backgroundColor: colors.tabPicked }]}
          >
            <Icon name={tab.icon} color={picked ? 'ink' : 'tabLabel'} />
            <Txt size={11} line={13} weight={picked ? 600 : 500} color={picked ? 'ink' : 'tabLabel'}>
              {tab.title}
            </Txt>
          </Touch>
        );
      })}
    </View>
  </>;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  place: { position: 'absolute', left: 16, right: 16, height: HEIGHT, borderRadius: 32 },
  blur: { overflow: 'hidden' },
  bar: {
    padding: 4,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    boxShadow: '0 6px 24px #0000001f',
  },
  tab: { flex: 1, borderRadius: 28, alignItems: 'center', justifyContent: 'center', gap: 4 },
});
