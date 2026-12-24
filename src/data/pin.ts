import { CryptoDigestAlgorithm, digestStringAsync, getRandomBytes } from 'expo-crypto';
import { getItem, setItem } from 'expo-secure-store';
import { afterWrongPin, NO_TRIES, type Tries } from '../domain/pin';

// Both live in the phone's secure storage. The PIN itself is never stored, only a salted hash of it.
const PIN = 'pin';
const TRIES = 'pinTries';

const hash = (salt: string, pin: string) => digestStringAsync(CryptoDigestAlgorithm.SHA256, salt + pin);

function read<T>(key: string): T | null {
  try {
    return JSON.parse(getItem(key) ?? 'null');
  } catch {
    return null; // the phone can no longer read it. "Forgot PIN?" sets a new one.
  }
}

export const readTries = () => read<Tries>(TRIES) ?? NO_TRIES;
const saveTries = (tries: Tries) => setItem(TRIES, JSON.stringify(tries));

export async function savePin(pin: string) {
  const salt = Array.from(getRandomBytes(16), (byte) => byte.toString(16).padStart(2, '0')).join('');
  setItem(PIN, JSON.stringify({ salt, hash: await hash(salt, pin) }));
  saveTries(NO_TRIES);
}

/** Counts a wrong try, also over a restart of the app. */
export async function checkPin(pin: string): Promise<boolean> {
  const stored = read<{ salt: string; hash: string }>(PIN);
  const right = !!stored && (await hash(stored.salt, pin)) === stored.hash;
  saveTries(right ? NO_TRIES : afterWrongPin(readTries(), Date.now()));
  return right;
}
