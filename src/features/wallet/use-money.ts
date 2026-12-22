import { formatPeso } from '../../domain/money';
import { useWallet } from '../../state/wallet';

/** Writes Wallet amounts, or dots in place of the numbers while they are hidden. */
export function useMoney() {
  const { hidden } = useWallet();
  return {
    hidden,
    money: (cents: number) => (hidden ? '₱••••' : formatPeso(cents)),
    spoken: hidden ? 'Amount hidden' : undefined,
  };
}
