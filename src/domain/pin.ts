export const PIN_LENGTH = 4;
const MOST_TRIES = 5;
const WAIT = 30_000;

/** Wrong tries so far, and until when the number pad waits (milliseconds since 1970). */
export type Tries = { wrong: number; until: number };
export const NO_TRIES: Tries = { wrong: 0, until: 0 };

export const afterWrongPin = ({ wrong }: Tries, now: number): Tries =>
  wrong + 1 < MOST_TRIES ? { wrong: wrong + 1, until: 0 } : { wrong: 0, until: now + WAIT };

/** Whole seconds left to wait. Never more than 30, also when the phone's clock was turned back. */
export const secondsLeft = ({ until }: Tries, now: number) => Math.ceil(Math.min(Math.max(until - now, 0), WAIT) / 1000);

/** Lock again after a minute away. A clock that was turned back also locks. */
export const awayTooLong = (leftAt: number, now: number) => now < leftAt || now - leftAt >= 60_000;
