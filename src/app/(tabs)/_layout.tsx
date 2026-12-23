import { Tabs } from 'expo-router/js-tabs';
import { BlurredUnderTabBar, TabBar } from '../../ui/tab-bar';
import { useColors } from '../../ui/theme';

export default function TabsLayout() {
  const { bg } = useColors();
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
