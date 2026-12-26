import { Tabs } from 'expo-router/js-tabs';
import { useOutsideTaps } from '../../features/outside/use-outside-taps';
import { useBillReminders } from '../../state/bill-reminders';
import { WalletInTab } from '../../state/wallet';
import { useWidgets } from '../../state/widgets';
import { BlurredUnderTabBar, TabBar } from '../../ui/tab-bar';
import { useColors } from '../../ui/theme';

/** Apart from the tabs, so a change of the entries does not draw all of them again. */
function Outside() {
  useBillReminders();
  useWidgets();
  useOutsideTaps();
  return null;
}

export default function TabsLayout() {
  const { bg } = useColors();
  return (
    <>
      <Outside />
      <Tabs
        tabBar={(props) => <TabBar {...props} />}
        screenLayout={({ children }) => (
          <WalletInTab>
            <BlurredUnderTabBar>{children}</BlurredUnderTabBar>
          </WalletInTab>
        )}
        backBehavior="none"
        screenOptions={{ headerShown: false, lazy: false, popToTopOnBlur: true, sceneStyle: { backgroundColor: bg } }}
      >
        <Tabs.Screen name="(wallet)" />
        <Tabs.Screen name="goal" />
        <Tabs.Screen name="overview" />
        <Tabs.Screen name="settings" />
      </Tabs>
    </>
  );
}
