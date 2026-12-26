import { useEffect, useState } from 'react';
import { Modal } from 'react-native';
import { checkPin, readTries, savePin } from '../../data/pin';
import { secondsLeft } from '../../domain/pin';
import { PinPad } from './pin-pad';
import { useConfirm } from './use-confirm';
import { WrongPin } from './wrong-pin';

type EnterProps = {
  title: string;
  onDone: () => void;
  /** Called instead of onDone when the user chose a new PIN, with the phone's own lock as proof. */
  onReset: () => void;
  onCancel?: () => void;
  canForget?: boolean;
  /** Shows the logo and a "PIN" button first. */
  gate?: boolean;
};

export function EnterPin({ title, onDone, onReset, onCancel, canForget, gate }: EnterProps) {
  const [tries, setTries] = useState(readTries);
  const [now, setNow] = useState(Date.now);
  const wait = secondsLeft(tries, now);
  const waiting = wait > 0;
  const [wrong, setWrong] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const { confirm, question } = useConfirm('Confirm it’s you', () => setChoosing(true));

  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [waiting]);

  const check = async (code: string) => {
    if (await checkPin(code)) return onDone();
    const next = readTries();
    setTries(next);
    setNow(Date.now());
    if (next.until) return; // the wait says it
    setWrong(true);
    return ''; // the window says it
  };
  const reset = () => {
    setWrong(false);
    confirm();
  };

  if (choosing) return <ChoosePin onDone={onReset} onCancel={onCancel} />;
  return (
    <>
      <PinPad
        title={title}
        wait={wait}
        wrong={wrong}
        onCode={check}
        onCancel={onCancel}
        onForgot={canForget ? confirm : undefined}
        gate={gate}
      />
      {wrong && <WrongPin onReset={reset} onRetry={() => setWrong(false)} />}
      {question}
    </>
  );
}

export function ChoosePin({ onDone, onCancel }: { onDone: () => void; onCancel?: () => void }) {
  const [first, setFirst] = useState('');
  const check = async (code: string) => {
    if (!first) return setFirst(code);
    if (code !== first) {
      setFirst('');
      return 'The PINs don’t match. Start again.';
    }
    await savePin(code);
    onDone();
  };
  return <PinPad title={first ? 'Repeat the PIN' : 'Choose a PIN'} onCode={check} onCancel={onCancel} />;
}

type Step = { title: string } | 'choose';

/** PIN screens for a page. Each step gives back whether the user finished it. A reset PIN ends it unfinished. */
export function usePinSteps() {
  const [open, setOpen] = useState<{ step: Step; end: (done: boolean) => void } | null>(null);
  const step = (next: Step) =>
    new Promise<boolean>((resolve) =>
      setOpen({
        step: next,
        end: (done) => {
          setOpen(null);
          resolve(done);
        },
      }),
    );

  const screen = open && (
    <Modal statusBarTranslucent navigationBarTranslucent onRequestClose={() => open.end(false)}>
      {open.step === 'choose' ? (
        <ChoosePin onDone={() => open.end(true)} onCancel={() => open.end(false)} />
      ) : (
        <EnterPin
          title={open.step.title}
          onDone={() => open.end(true)}
          onReset={() => open.end(false)}
          onCancel={() => open.end(false)}
        />
      )}
    </Modal>
  );
  return { step, screen };
}
