import type { ComponentProps } from 'react';
import { Tabs } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from './icon';
import type { ICONS } from './icons';
import { Txt } from './text';
import { useColors } from './theme';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const HEIGHT = 64;
const useBottom = () => Math.max(24, useSafeAreaInsets().bottom + 8);

/** Room to leave under a screen's content, so the floating bar never covers it. */
export const useTabBarSpace = () => useBottom() + HEIGHT + 22;

export const TABS: Record<string, { title: string; icon: keyof typeof ICONS }> = {
  '(wallet)': { title: 'Wallet', icon: 'wallet' },
  goal: { title: 'Goal', icon: 'goal' },
  overview: { title: 'Insights', icon: 'overview' },
  settings: { title: 'Settings', icon: 'settings' },
};

// shortcut: no blur behind the bar, only a nearly solid color. Add expo-blur once it can be tried on a real phone.
export function TabBar({ state, emitter, navigateToTab }: TabBarProps) {
  const colors = useColors();
  return (
    <View
      role="tablist"
      style={[styles.bar, { bottom: useBottom(), backgroundColor: colors.tabBar, borderColor: colors.tabEdge }]}
    >
      {state.routes.map((route, i) => {
        const tab = TABS[route.name];
        if (!tab) return null;
        const picked = state.index === i;
        return (
          <Pressable
            key={route.key}
            role="tab"
            aria-selected={picked}
            accessibilityLabel={tab.title}
            onPress={() => {
              const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!picked && !event.defaultPrevented) navigateToTab(route.key);
            }}
            style={[styles.tab, picked && { backgroundColor: colors.tabPicked }]}
          >
            <Icon name={tab.icon} color={picked ? 'ink' : 'tabLabel'} />
            <Txt size={11} line={13} weight={picked ? 600 : 500} color={picked ? 'ink' : 'tabLabel'}>
              {tab.title}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 16,
    right: 16,
    height: HEIGHT,
    padding: 4,
    borderRadius: 32,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    boxShadow: '0 6px 24px #0000001f',
  },
  tab: { flex: 1, borderRadius: 28, alignItems: 'center', justifyContent: 'center', gap: 4 },
});
