import { useWallet } from '../../state/wallet';
import { IconButton } from '../../ui/controls';

/** Hides every amount on Wallet, its lists and Overview, and shows them again. */
export function EyeButton() {
  const { hidden, toggleHidden } = useWallet();
  return (
    <IconButton
      icon={hidden ? 'eye-crossed' : 'eye-open'}
      label={hidden ? 'Show amounts' : 'Hide amounts'}
      size={20}
      color="label"
      onPress={toggleHidden}
      style={{ margin: -12 }} // 44 to tap, 20 in the layout
    />
  );
}
