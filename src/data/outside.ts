let open = 0;

/** True while Savely itself has opened one of Android's screens. App lock does not count that as leaving the app. */
export const isOutside = () => open > 0;

export async function outside<T>(visit: () => Promise<T>): Promise<T> {
  open++;
  try {
    return await visit();
  } finally {
    open--;
  }
}
