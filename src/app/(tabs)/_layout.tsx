import { Tabs } from 'expo-router/js-tabs';
import { useState } from 'react';
import { SelectDue, DueNotification, useOutsideTaps, type DueTarget } from '../../features/outside/use-outside-taps';
import { useBillReminders } from '../../state/bill-reminders';
import { WalletInTab } from '../../state/wallet';
import { useWidgets } from '../../state/widgets';
import { BlurredUnderTabBar, TabBar } from '../../ui/tab-bar';
import { useColors } from '../../ui/theme';

/** Apart from the tabs, so a change of the entries does not draw all of them again. */
function Outside({ select }: { select: (target: DueTarget) => void }) {
  useBillReminders();
  useWidgets();
  useOutsideTaps(select);
  return null;
}

export default function TabsLayout() {
  const { bg } = useColors();
  const [target, select] = useState<DueTarget>();
  return (
    <SelectDue value={select}><DueNotification value={target}>
      <Outside select={select} />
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
        <Tabs.Screen name="dues" />
        <Tabs.Screen name="overview" />
        <Tabs.Screen name="settings" />
      </Tabs>
    </DueNotification></SelectDue>
  );
}
