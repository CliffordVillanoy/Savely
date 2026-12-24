import {
  authenticateAsync,
  cancelAuthenticate,
  getEnrolledLevelAsync,
  SecurityLevel,
} from 'expo-local-authentication';
import { outside } from './outside';

/** What the phone can ask for: a fingerprint, only its own PIN or pattern, or nothing. */
export async function phoneLock(): Promise<'finger' | 'pin' | 'none'> {
  const level = await getEnrolledLevelAsync();
  return level >= SecurityLevel.BIOMETRIC_WEAK ? 'finger' : level === SecurityLevel.SECRET ? 'pin' : 'none';
}

/** Android asks for the fingerprint, or for the phone's own PIN. False when the user closes that window. */
export async function confirmOwner(title: string): Promise<boolean> {
  // Android can drop a request without an answer when the screen turns off. That one would block every next one.
  await cancelAuthenticate();
  const { success } = await outside(() => authenticateAsync({ promptMessage: title }));
  return success;
}
