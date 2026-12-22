import { Tabs } from 'expo-router/js-tabs';
import { TabBar } from '../../ui/tab-bar';
import { useColors } from '../../ui/theme';

export default function TabsLayout() {
  const { bg } = useColors();
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      backBehavior="none"
      screenOptions={{ headerShown: false, popToTopOnBlur: true, sceneStyle: { backgroundColor: bg } }}
    >
      <Tabs.Screen name="(wallet)" />
      <Tabs.Screen name="goal" />
      <Tabs.Screen name="overview" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}
