import { useState } from 'react';
import { confirmOwner, phoneLock } from '../../data/phone-lock';
import { QuestionBox, type Question } from '../../ui/sheet';

export const NO_PHONE_LOCK: Question = {
  title: 'No screen lock on this phone',
  note: 'Set one in the settings of your phone first.',
  no: 'OK',
};

/** Asks for the phone's fingerprint or its own PIN. */
export function useConfirm(title: string, onConfirmed: () => void) {
  const [missing, setMissing] = useState(false);
  const confirm = async () => {
    try {
      if ((await phoneLock()) === 'none') setMissing(true);
      else if (await confirmOwner(title)) onConfirmed();
    } catch {
      // Stays locked. The button is still there to try again.
    }
  };
  return { confirm, question: missing && <QuestionBox {...NO_PHONE_LOCK} onNo={() => setMissing(false)} /> };
}
