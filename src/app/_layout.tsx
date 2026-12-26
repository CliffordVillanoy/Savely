import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { useFonts } from 'expo-font';
import { Slot } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { deletePhotos } from '../data/receipt-reader';
import { AppLock } from '../features/lock/app-lock';
import { Onboarding } from '../features/onboarding/onboarding';
import { SettingsProvider } from '../state/settings';
import { WalletProvider } from '../state/wallet';
import { PageBehindSheets } from '../ui/sheet';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });
  const ready = loaded || !!error; // without Inter the app still works in the phone's own font

  useEffect(() => {
    if (!ready) return;
    // Two frames later the first page is on the screen, so nothing empty shows in between.
    requestAnimationFrame(() => requestAnimationFrame(() => SplashScreen.hideAsync()));
  }, [ready]);

  useEffect(deletePhotos, []); // left over when the app was closed during a scan

  if (!ready) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style="auto" />
        <WalletProvider>
          <SettingsProvider>
            <AppLock>
              <Onboarding>
                <PageBehindSheets>
                  <Slot />
                </PageBehindSheets>
              </Onboarding>
            </AppLock>
          </SettingsProvider>
        </WalletProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
