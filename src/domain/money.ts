export const groupThousands = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');

/** Amounts are whole centavos everywhere in the app. */
export function formatPeso(cents: number): string {
  const abs = Math.abs(cents);
  const rest = abs % 100;
  const pesos = groupThousands(Math.floor(abs / 100));
  return `${cents < 0 ? '−' : ''}₱${pesos}${rest ? '.' + String(rest).padStart(2, '0') : ''}`;
}
