import { File, FileMode } from 'expo-file-system';
import { ResultCode, startActivityAsync } from 'expo-intent-launcher';
import { outside } from './outside';

const TOO_BIG = 20_000_000; // bytes, far above any real file for Savely. Reading a picked film would crash the app.
const UNREADABLE = Uint8Array.of(0);

const withoutMark = (text: string) => text.replace(/^\uFEFF/, ''); // reading a file may drop its byte order mark

/** Opens Android's save screen. False when the user went back without saving. */
// shortcut: Android only. iOS needs its own way to save a file, for example the share sheet.
export async function saveFile(name: string, type: 'application/json' | 'text/csv', text: string): Promise<boolean> {
  const { resultCode, data } = await outside(() =>
    startActivityAsync('android.intent.action.CREATE_DOCUMENT', {
      category: 'android.intent.category.OPENABLE',
      type,
      extra: { 'android.intent.extra.TITLE': name },
    }),
  );
  if (resultCode !== ResultCode.Success || !data) return false;

  const file = new File(data);
  // Not file.write(): that leaves the end of a longer file in place when the user saves over one.
  const handle = file.open(FileMode.Truncate);
  try {
    await handle.writeBytes(new TextEncoder().encode(text));
  } finally {
    handle.close();
  }
  if (withoutMark(await file.text()) !== withoutMark(text)) throw new Error('The saved file is not complete');
  return true;
}

/** Opens Android's file picker. Null when the user went back without choosing. */
export async function pickFile(): Promise<{ name: string; bytes: Uint8Array } | null> {
  const picked = await outside(() => File.pickFileAsync());
  if (picked.canceled) return null;
  const { result: file } = picked;
  return { name: file.name, bytes: file.size > TOO_BIG ? UNREADABLE : await file.bytes() };
}
