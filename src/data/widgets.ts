import { requireNativeModule } from 'expo';
import type { WidgetData } from '../domain/widgets';

type HomeWidgets = { update: (data: string) => Promise<void> };

/** Draws all widgets on the home screen again, in modules/home-widgets. */
export const updateWidgets = (data: WidgetData) =>
  requireNativeModule<HomeWidgets>('HomeWidgets').update(JSON.stringify(data));
