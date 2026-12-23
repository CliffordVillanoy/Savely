import { CardStyleInterpolators, Stack, type StackCardStyleInterpolator } from 'expo-router/js-stack';
import { Animated, Easing, useWindowDimensions } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useColors } from './theme';

const MOVE = { animation: 'timing', config: { duration: 400, easing: Easing.bezier(0.32, 0.72, 0, 1) } } as const;

/** The iOS slide, with the screen behind moving 25% of the width. */
const slide: StackCardStyleInterpolator = (props) => {
  const { current, next, layouts } = props;
  const { width } = layouts.screen;
  const move = (progress: typeof current.progress, from: number, to: number) =>
    progress.interpolate({ inputRange: [0, 1], outputRange: [from, to], extrapolate: 'clamp' });
  const own = move(current.progress, width, 0);
  return {
    ...CardStyleInterpolators.forHorizontalIOS(props),
    cardStyle: {
      transform: [{ translateX: next ? Animated.add(own, move(next.progress, 0, -width / 4)) : own }],
    },
  };
};

/** A tab whose next screen slides in from the right and follows the finger back, as on iOS. */
export function SlidingStack() {
  const { bg } = useColors();
  const { width } = useWindowDimensions();
  const still = useReducedMotion();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: still ? 'none' : 'slide_from_right',
        gestureEnabled: !still,
        gestureDirection: 'horizontal',
        // From anywhere, as on iOS 26: Android keeps the very edge of the screen for its own back gesture.
        gestureResponseDistance: width,
        transitionSpec: { open: MOVE, close: MOVE },
        cardStyleInterpolator: still ? CardStyleInterpolators.forNoAnimation : slide,
        cardStyle: { backgroundColor: bg },
      }}
    />
  );
}
