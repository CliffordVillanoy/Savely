import { SvgXml } from 'react-native-svg';
import { ICONS } from './icons';
import { useColors, type Colors } from './theme';

type Props = { name: keyof typeof ICONS; size?: number; color?: keyof Colors };

export function Icon({ name, size = 24, color = 'ink' }: Props) {
  return <SvgXml xml={ICONS[name]} width={size} height={size} color={useColors()[color]} />;
}
