import { useEffect, useEffectEvent } from 'react';
import { AppState } from 'react-native';
import { updateWidgets } from '../data/widgets';
import { today } from '../domain/date';
import { widgetData } from '../domain/widgets';
import { useSettings } from './settings';
import { useWallet } from './wallet';

/** The widgets follow every change, and the current month when Savely opens or goes to the background. */
export function useWidgets() {
  const { entries, hidden } = useWallet();
  const { lock = 'off' } = useSettings();
  const secret = hidden || lock !== 'off';

  const update = useEffectEvent(async () => {
    try {
      await updateWidgets(widgetData(entries, today(), secret));
    } catch {
      // The next change or start tries again.
    }
  });

  useEffect(() => {
    update();
  }, [entries, secret]);
  useEffect(() => {
    const change = AppState.addEventListener('change', () => update());
    return () => change.remove();
  }, []);
}
