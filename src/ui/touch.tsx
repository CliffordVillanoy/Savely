import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

type Props = Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle> };

/** Something to tap. It dims at once under the finger, as on iOS. */
export function Touch({ style, ...rest }: Props) {
  return <Pressable {...rest} style={({ pressed }) => [style, pressed && { opacity: 0.5 }]} />;
}
