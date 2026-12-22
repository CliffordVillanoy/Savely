import { File, FileMode } from 'expo-file-system';
import { ResultCode, startActivityAsync } from 'expo-intent-launcher';

const TOO_BIG = 20_000_000; // bytes, far above any real backup. Reading a picked film would crash the app.

/** Opens Android's save screen. False when the user went back without saving. */
// shortcut: Android only. iOS needs its own way to save a file, for example the share sheet.
export async function saveFile(name: string, text: string): Promise<boolean> {
  const { resultCode, data } = await startActivityAsync('android.intent.action.CREATE_DOCUMENT', {
    category: 'android.intent.category.OPENABLE',
    type: 'application/json',
    extra: { 'android.intent.extra.TITLE': name },
  });
  if (resultCode !== ResultCode.Success || !data) return false;

  const file = new File(data);
  // Not file.write(): that leaves the end of a longer file in place when the user saves over one.
  const handle = file.open(FileMode.Truncate);
  try {
    await handle.writeBytes(new TextEncoder().encode(text));
  } finally {
    handle.close();
  }
  if ((await file.text()) !== text) throw new Error('The backup file is not complete');
  return true;
}

/** Opens Android's file picker. Null when the user went back without choosing. */
export async function pickFile(): Promise<string | null> {
  const picked = await File.pickFileAsync();
  if (picked.canceled) return null;
  return picked.result.size > TOO_BIG ? '' : picked.result.text();
}
