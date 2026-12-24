import { requireNativeModule } from 'expo';
import { Camera } from 'expo-camera';
import { Directory, Paths } from 'expo-file-system';
import type { Word } from '../domain/receipt';
import { outside } from './outside';

type ReceiptReader = { readWords: (uri: string) => Promise<Word[]> };

/** The words on a photo. All of it happens on the phone, in modules/receipt-reader. */
export const readWords = (uri: string) => requireNativeModule<ReceiptReader>('ReceiptReader').readWords(uri);

/** Android asks the user, unless it has been refused for good. */
export const askForCamera = async () => (await outside(() => Camera.requestCameraPermissionsAsync())).granted;

/** Deletes every photo of a receipt. expo-camera keeps them in this folder of the cache. */
export function deletePhotos() {
  try {
    const photos = new Directory(Paths.cache, 'Camera');
    if (photos.exists) photos.delete();
  } catch {
    // The next start of the app tries again.
  }
}
