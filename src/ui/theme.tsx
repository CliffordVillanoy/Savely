import { createContext, use, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { Easing } from 'react-native-reanimated';

const light = {
  bg: '#f2f2f7',
  card: '#ffffff',
  ink: '#1c1c1e',
  onInk: '#ffffff',
  label: '#636366',
  zero: '#6e6e73',
  savings: '#2ea66c',
  expenses: '#c0362c',
  recent: '#d33a2f',
  savingsFill: '#1e8656',
  expensesFill: '#d83c31',
  summaryText: '#000000',
  goal: '#1c7a4e',
  red: '#c0362c',
  amber: '#845500',
  track: '#e3e3e9',
  stepTrack: '#d9d9df',
  picked: '#ffffff',
  line: '#e5e5ea',
  tabBar: '#ffffffc7',
  tabBarSolid: '#fffffff2',
  tabEdge: '#0000001a',
  tabLabel: '#55555a',
  tabPicked: '#0000000f',
  disabled: '#d1d1d6',
  onDisabled: '#55555a',
  disabledIcon: '#aeaeb2',
  questionButton: '#ececf0',
  quietButton: '#ececf0',
  pinButton: '#2c2c2e',
  pencil: '#8e8e93',
  wheelBand: '#7878801f',
};
export type Colors = typeof light;

const dark: Colors = {
  bg: '#1c1c1e',
  card: '#2c2c2e',
  ink: '#ffffff',
  onInk: '#1c1c1e',
  label: '#b4b4b8',
  zero: '#a5a5ab',
  savings: '#2ea66c',
  expenses: '#ff8a80',
  recent: '#ff6b60',
  savingsFill: '#218559',
  expensesFill: '#c4483f',
  summaryText: '#ffffff',
  goal: '#55cb92',
  red: '#ff8a80',
  amber: '#ffd36e',
  track: '#7878805c',
  stepTrack: '#48484a',
  picked: '#6c6c70',
  line: '#7878805c',
  tabBar: '#2c2c2ed9',
  tabBarSolid: '#2c2c2ef2',
  tabEdge: '#ffffff26',
  tabLabel: '#b4b4b8',
  tabPicked: '#ffffff24',
  disabled: '#48484a',
  onDisabled: '#b4b4b8',
  disabledIcon: '#7c7c80',
  questionButton: '#3a3a3c',
  quietButton: '#48484a',
  pinButton: '#ffffff',
  pencil: '#8e8e93',
  wheelBand: '#7878801f',
};

const OnSheet = createContext(false);

/** In dark mode, what lies on a sheet is one step lighter. */
export const SheetSurface = ({ children }: { children: ReactNode }) => <OnSheet value={true}>{children}</OnSheet>;

export function useColors(): Colors {
  const onSheet = use(OnSheet);
  if (useColorScheme() !== 'dark') return light;
  return onSheet ? { ...dark, bg: '#2c2c2e', card: '#3a3a3c' } : dark;
}

export const SLIDE = Easing.bezier(0.32, 0.72, 0, 1);
export const SETTLE = Easing.bezier(0.2, 0.8, 0.2, 1);
