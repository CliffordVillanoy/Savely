import { StatusBar } from 'expo-status-bar';
import { createContext, use, useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react';
import { Alert, Keyboard, Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  SlideInDown,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { Pill } from './controls';
import { Txt } from './text';
import { confirm } from './haptics';
import { SheetSurface, SLIDE, useColors } from './theme';
import { Touch } from './touch';

const MOVE = { duration: 350, easing: SLIDE };

/** How far a tall sheet is open, 0 to 1. The page behind shrinks with it. */
const Depth = createContext<SharedValue<number> | null>(null);

export function PageBehindSheets({ children }: { children: ReactNode }) {
  const depth = useSharedValue(0);
  const shrink = useAnimatedStyle(() => ({
    borderRadius: 44 * Math.min(depth.get(), 1),
    transform: [{ translateY: 14 * depth.get() }, { scale: 1 - 0.08 * depth.get() }],
  }));
  return (
    <Depth value={depth}>
      <View style={styles.behind}>
        <Animated.View style={[styles.page, shrink]}>{children}</Animated.View>
      </View>
    </Depth>
  );
}

/** Without `yes` it is a message with one button. `alt` is a second way to go on. */
export type Question = {
  title: string;
  note?: string;
  yes?: string;
  onYes?: () => void;
  alt?: string;
  onAlt?: () => void;
  no: string;
  /** `yes` and `alt` are red, because most questions are about losing something. Calm ones are not. */
  calm?: boolean;
};
export type SheetHandle = {
  close: () => void;
  ask: (question: Question) => void;
  /** Closes only when the phone really stored the change, so no input is lost. */
  store: (change: () => void, failed: string) => void;
};

const KeyboardOpen = createContext(false);
export const useKeyboardOpen = () => use(KeyboardOpen);

type Props = {
  ref: Ref<SheetHandle>;
  title: string;
  action: string;
  actionDisabled?: boolean;
  hideCancel?: boolean;
  onBack?: () => void;
  onAction: () => void;
  /** Called after the sheet has slid away. The parent then stops rendering it. */
  onClosed: () => void;
  /** Fills the screen up to the status bar and shrinks the page behind. */
  tall?: boolean;
  /** Set while closing would lose input: the question to ask first. */
  unsaved?: string | false;
  /** Off when the content scrolls by itself. The top row still pulls the sheet down. */
  pullContent?: boolean;
  children: ReactNode;
};

/** A bottom sheet that is open for as long as it is rendered. */
export function Sheet(props: Props) {
  const { ref, title, action, actionDisabled, onAction, onClosed, tall = false, unsaved, pullContent = true } = props;
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const depth = use(Depth);
  const open = useSharedValue(0);
  const height = useSharedValue(window.height);
  const pulledFrom = useSharedValue(1);
  const [question, setQuestion] = useState<Question | null>(null);
  const [leaving, setLeaving] = useState(false);
  const closing = useRef(false);
  const shown = useRef(false);
  const [screen, setScreen] = useState(0);
  const keyboardTop = useKeyboardTop();
  const keyboard = keyboardTop === null ? 0 : Math.max(screen - keyboardTop, 0);

  useAnimatedReaction(
    () => open.get(),
    (value) => {
      if (tall && depth) depth.set(value);
    },
  );

  // Storing a change draws the parent again while the sheet slides away, so its newest handler must run.
  const newestOnClosed = useRef(onClosed);
  useEffect(() => {
    newestOnClosed.current = onClosed;
  });
  const closed = () => newestOnClosed.current();

  const close = () => {
    if (closing.current) return;
    closing.current = true;
    setLeaving(true);
    setQuestion(null);
    Keyboard.dismiss();
    open.set(withTiming(0, MOVE, () => scheduleOnRN(closed)));
  };
  const ask = (next: Question) => {
    Keyboard.dismiss();
    setQuestion(next);
  };
  /** Closes the question first, so that its answer can open the next one. */
  const answer = (choice?: () => void) => () => {
    setQuestion(null);
    choice?.();
  };
  const leave = () => {
    if (closing.current) return;
    if (!unsaved) return close();
    open.set(withTiming(1, MOVE));
    ask({ title: unsaved, yes: 'Discard', no: 'Keep editing', onYes: close });
  };
  const store = (change: () => void, failed: string) => {
    try {
      change();
    } catch {
      setQuestion(null);
      Alert.alert(failed, 'Please try again.');
      return;
    }
    confirm();
    close();
  };
  useImperativeHandle(ref, () => ({ close, ask, store }));

  const pull = usePanGesture({
    enabled: !leaving && !question,
    activeOffsetY: [-6, 6],
    onActivate: () => {
      pulledFrom.set(open.get());
    },
    onUpdate: (e) => {
      const next = pulledFrom.get() - e.translationY / height.get();
      open.set(next > 1 ? 1 + (next - 1) * 0.12 : Math.max(next, 0)); // resists past the top
    },
    onDeactivate: (e) => {
      const speed = Math.max(-2, Math.min(2, e.velocityY / 1000));
      if (open.get() - (speed * 120) / height.get() > 0.5) open.set(withTiming(1, MOVE));
      else scheduleOnRN(leave);
    },
  });

  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - open.get()) * height.get() }] }));
  const dim = useAnimatedStyle(() => ({ opacity: interpolate(open.get(), [0, 1], [0, 0.35], 'clamp') }));

  const top = (
    <View style={styles.top}>
      <View style={styles.side}>
        {(!props.hideCancel || props.onBack) && (
          <Touch role="button" onPress={props.onBack ?? leave} style={styles.cancel}>
            <Txt>{props.onBack ? 'Back' : 'Cancel'}</Txt>
          </Touch>
        )}
      </View>
      <Txt weight={600} role="heading" numberOfLines={1} adjustsFontSizeToFit style={styles.title}>
        {title}
      </Txt>
      <View style={[styles.side, styles.end]}>
        {!!action && <Pill
          title={action}
          padding={12}
          disabled={actionDisabled}
          onPress={() => {
            if (!closing.current) onAction(); // a second tap must not save twice
          }}
        />}
      </View>
    </View>
  );
  const content = <KeyboardOpen value={keyboard > 0}>{props.children}</KeyboardOpen>;

  return (
    <Modal transparent statusBarTranslucent navigationBarTranslucent onRequestClose={question ? () => setQuestion(null) : leave}>
      {tall && <StatusBar style="light" />}
      <GestureHandlerRootView style={styles.fill} onLayout={(e) => setScreen(e.nativeEvent.layout.height)}>
        <View
          style={styles.fill}
          pointerEvents={leaving ? 'none' : 'auto'}
          importantForAccessibility={question ? 'no-hide-descendants' : 'auto'}
        >
          <Animated.View style={[StyleSheet.absoluteFill, styles.black, dim]}>
            <Pressable style={styles.fill} onPress={leave} accessible={false} />
          </Animated.View>
          <SheetSurface>
            <Animated.View
              accessibilityViewIsModal
              onLayout={(e) => {
                height.set(e.nativeEvent.layout.height);
                if (shown.current) return;
                shown.current = true;
                open.set(withTiming(1, MOVE));
              }}
              style={[styles.sheet, tall && { top: insets.top + 8 }, slide]}
            >
              <Surface bottom={keyboard ? keyboard + 12 : Math.max(30, insets.bottom + 12)} fill={tall}>
                {pullContent ? (
                  <GestureDetector gesture={pull}>
                    <View style={[styles.stack, tall && styles.fill]}>
                      {top}
                      {content}
                    </View>
                  </GestureDetector>
                ) : (
                  <>
                    <GestureDetector gesture={pull}>{top}</GestureDetector>
                    {content}
                  </>
                )}
              </Surface>
            </Animated.View>
          </SheetSurface>
        </View>
        {question && (
          <QuestionBox {...question} onYes={answer(question.onYes)} onAlt={answer(question.onAlt)} onNo={answer()} />
        )}
      </GestureHandlerRootView>
    </Modal>
  );
}

function Surface({ bottom, fill, children }: { bottom: number; fill: boolean; children: ReactNode }) {
  const { bg } = useColors();
  return (
    <View style={[styles.surface, fill && styles.fill, { backgroundColor: bg, paddingBottom: bottom }]}>
      {children}
      {/* Seen when the sheet is pulled past its top. */}
      <View style={[styles.below, { backgroundColor: bg }]} />
    </View>
  );
}

/** A question on a page, where no sheet is open. */
export function PageQuestion(props: Question & { onNo: () => void }) {
  return (
    <Modal transparent statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={props.onNo}>
      <QuestionBox {...props} />
    </Modal>
  );
}

export function QuestionBox({ title, note, yes, onYes, alt, onAlt, no, onNo, calm }: Question & { onNo: () => void }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const primary = [styles.answer, styles.firstAnswer, { backgroundColor: calm || !yes ? colors.ink : colors.questionButton }];
  return (
    <View style={[StyleSheet.absoluteFill, styles.question, { paddingBottom: Math.max(28, insets.bottom + 12) }]}>
      <Animated.View
        role="alertdialog"
        accessibilityViewIsModal
        entering={SlideInDown.duration(300).easing(SLIDE)}
        style={[styles.box, { backgroundColor: colors.card }]}
      >
        <Txt weight={600} style={styles.centered}>
          {title}
        </Txt>
        {note && (
          <Txt size={15} line={20} color="label" style={[styles.centered, styles.note]}>
            {note}
          </Txt>
        )}
        {yes && (
          <Touch role="button" onPress={onYes} style={primary}>
            <Txt weight={600} color={calm ? 'onInk' : 'red'}>
              {yes}
            </Txt>
          </Touch>
        )}
        {alt && (
          <Touch role="button" onPress={onAlt} style={styles.answer}>
            <Txt weight={500} color={calm ? 'ink' : 'red'}>
              {alt}
            </Txt>
          </Touch>
        )}
        <Touch role="button" onPress={onNo} style={yes ? styles.answer : primary}>
          <Txt weight={yes ? 400 : 600} color={yes ? 'ink' : 'onInk'}>
            {no}
          </Txt>
        </Touch>
      </Animated.View>
    </View>
  );
}

/** Where the phone's keyboard starts, or null while it is closed. */
function useKeyboardTop() {
  const [top, setTop] = useState<number | null>(null);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (e) => setTop(e.endCoordinates.screenY));
    const hide = Keyboard.addListener('keyboardDidHide', () => setTop(null));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return top;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  behind: { flex: 1, backgroundColor: '#000000' },
  page: { flex: 1, overflow: 'hidden' },
  black: { backgroundColor: '#000000' },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  surface: { borderTopLeftRadius: 36, borderTopRightRadius: 36, paddingHorizontal: 16, gap: 12 },
  stack: { gap: 12 },
  below: { position: 'absolute', left: 0, right: 0, top: '100%', height: 120 },
  top: { flexDirection: 'row', alignItems: 'center', height: 64 },
  side: { flex: 1, minWidth: 80, alignItems: 'flex-start' }, // a long title must not squeeze the buttons
  end: { alignItems: 'flex-end' },
  title: { flexShrink: 1, marginHorizontal: 8 },
  cancel: { height: 44, paddingHorizontal: 8, justifyContent: 'center' },
  question: { backgroundColor: '#00000059', justifyContent: 'flex-end', paddingHorizontal: 12 },
  box: { borderRadius: 32, paddingTop: 20, paddingHorizontal: 14, paddingBottom: 14 },
  centered: { textAlign: 'center' },
  note: { marginTop: 6 },
  answer: { height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  firstAnswer: { marginTop: 18 },
});
