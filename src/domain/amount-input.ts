import { groupThousands } from './money.ts';

export const BACKSPACE = '⌫';

/** The text on the number pad after one key: 7 digits, a point, 2 digits at most. */
export function pressKey(input: string, key: string): string {
  if (key === BACKSPACE) return input.slice(0, -1);
  if (key === '.') return input.includes('.') ? input : `${input || '0'}.`;
  const [pesos, centavos] = input.split('.');
  if (centavos === undefined ? pesos.length >= 7 : centavos.length >= 2) return input;
  return input === '0' ? key : input + key;
}

export function inputToCents(input: string): number {
  const [pesos, centavos = ''] = input.split('.');
  return Number(pesos || 0) * 100 + Number(centavos.padEnd(2, '0'));
}

export function centsToInput(cents: number): string {
  const rest = cents % 100;
  return String(Math.floor(cents / 100)) + (rest ? `.${String(rest).padStart(2, '0')}` : '');
}

export function formatInput(input: string): string {
  const [pesos, centavos] = input.split('.');
  return `₱${groupThousands(Number(pesos || 0))}${centavos === undefined ? '' : `.${centavos}`}`;
}
