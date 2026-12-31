import { walletAmount } from '../../domain/wallet';
import { formatPeso } from '../../domain/money';
import { useWallet } from '../../state/wallet';

/** Writes Wallet amounts, or dots in place of the numbers while they are hidden. */
export function useMoney() {
  const { hidden } = useWallet();
  return {
    hidden,
    fixed: (cents: number, sign?: '+' | '−') => walletAmount(cents, hidden, sign),
    money: (cents: number) => (hidden ? '₱••••' : formatPeso(cents)),
    spoken: hidden ? 'Amount hidden' : undefined,
  };
}
