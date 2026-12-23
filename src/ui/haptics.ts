import { AndroidHaptics, performAndroidHapticsAsync } from 'expo-haptics';
import { Platform } from 'react-native';

// Uses the phone's own touch feedback, so it needs no permission and stays off when the user turned it off.
// shortcut: Android only. iOS needs selectionAsync and notificationAsync from the same package.
const feel = (type: AndroidHaptics) => {
  if (Platform.OS === 'android') performAndroidHapticsAsync(type).catch(() => {}); // an older phone may not have it
};

/** A small tick: a tab, a switch or a wheel moved one step. */
export const tick = () => feel(AndroidHaptics.Clock_Tick);
/** Something was saved or deleted. */
export const confirm = () => feel(AndroidHaptics.Confirm);
