import { Stack } from 'expo-router';
import { useColors } from './theme';

/** A tab whose next screen slides in from the right, as on iOS. */
export function SlidingStack() {
  const { bg } = useColors();
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'ios_from_right', contentStyle: { backgroundColor: bg } }} />
  );
}
