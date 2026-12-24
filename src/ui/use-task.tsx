import { useRef, useState } from 'react';
import { PageQuestion, type Question } from './sheet';

const RETRY = { note: 'Please try again.', no: 'OK' };

/** For a page: runs one thing at a time, and shows a question or what went wrong in `box`. */
export function useTask() {
  const [question, setQuestion] = useState<Question | null>(null);
  const busy = useRef(false);

  /** A second tap must not open Android's screen twice. */
  const run = async (task: () => void | Promise<void>, failed: Omit<Question, 'no'> & { no?: string }) => {
    if (busy.current) return;
    busy.current = true;
    try {
      await task();
    } catch {
      setQuestion({ ...RETRY, ...failed });
    }
    busy.current = false;
  };
  /** Closes the question first, so that its answer can open the next one. */
  const closing = (answer?: () => void) => () => {
    setQuestion(null);
    answer?.();
  };

  const box = question && (
    <PageQuestion
      {...question}
      onYes={closing(question.onYes)}
      onAlt={closing(question.onAlt)}
      onNo={closing()}
    />
  );
  return { run, ask: setQuestion, box };
}

export const BACKUP_FAILED = { title: 'Your data could not be backed up.' };
