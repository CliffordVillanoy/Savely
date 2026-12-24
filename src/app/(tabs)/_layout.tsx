import { Tabs } from 'expo-router/js-tabs';
import { useOutsideTaps } from '../../features/outside/use-outside-taps';
import { useBillReminders } from '../../state/bill-reminders';
import { useWidgets } from '../../state/widgets';
import { BlurredUnderTabBar, TabBar } from '../../ui/tab-bar';
import { useColors } from '../../ui/theme';

export default function TabsLayout() {
  const { bg } = useColors();
  useBillReminders();
  useWidgets();
  useOutsideTaps();
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenLayout={({ children }) => <BlurredUnderTabBar>{children}</BlurredUnderTabBar>}
      backBehavior="none"
      screenOptions={{ headerShown: false, lazy: false, popToTopOnBlur: true, sceneStyle: { backgroundColor: bg } }}
    >
      <Tabs.Screen name="(wallet)" />
      <Tabs.Screen name="goal" />
      <Tabs.Screen name="overview" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}
