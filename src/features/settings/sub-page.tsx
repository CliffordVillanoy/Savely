import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Screen, TitleBar } from '../../ui/screen';

/** A page that slid in over Settings. */
export function SubPage({ title, size, children }: { title: string; size?: number; children: ReactNode }) {
  const router = useRouter();
  return (
    <Screen>
      <TitleBar title={title} size={size} back="Back to Settings" onBack={() => router.back()} />
      {children}
    </Screen>
  );
}
