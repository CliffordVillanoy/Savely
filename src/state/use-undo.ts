import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import type { Undo } from '../data/undo';

type Notice = { message: string; action?: Undo };
export function useUndo(reload: () => void) {
  const [notice, set] = useState<Notice>();
  const current = useRef<Notice | undefined>(undefined);
  function show(next?: Notice) {
    current.current = next;
    set(next);
  }
  useEffect(() => {
    if (!notice) return;
    AccessibilityInfo.announceForAccessibility(notice.message + (notice.action ? '. Undo available.' : ''));
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const timeout = Platform.OS === 'android' ? AccessibilityInfo.getRecommendedTimeoutMillis(5000) : Promise.resolve(5000);
    Promise.all([timeout, AccessibilityInfo.isScreenReaderEnabled()]).catch(() => [5000,true] as const)
      .then(([delay,reader]) => {
        if (active) timer = setTimeout(() => {
          if (current.current === notice) show();
        }, Math.max(delay,reader ? 15000 : 5000));
      });
    return () => { active = false; clearTimeout(timer); };
  }, [notice]);
  function undo() {
    if (!notice?.action || current.current !== notice) return;
    current.current = undefined;
    try {
      notice.action.restore();
      show({ message: notice.action.result });
    } catch {
      show({ message: 'Couldn’t undo. Check your latest changes.' });
    }
    reload();
  }
  return { notice, undo, offer: (action?: Undo) => show(action && { action, message: action.message }) };
}
