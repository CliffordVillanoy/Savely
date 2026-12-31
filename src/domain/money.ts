export const groupThousands = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');

/** Amounts are whole centavos everywhere in the app. */
export function formatPeso(cents: number, fixedDecimals = false): string {
  const abs = Math.abs(cents);
  const rest = abs % 100;
  const pesos = groupThousands(Math.floor(abs / 100));
  return `${cents < 0 ? '−' : ''}₱${pesos}${rest || fixedDecimals ? '.' + String(rest).padStart(2, '0') : ''}`;
}
