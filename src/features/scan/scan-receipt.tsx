import { useEffect, useRef, useState } from 'react';
import { Modal } from 'react-native';
import { deletePhotos } from '../../data/receipt-reader';
import { QuestionBox } from '../../ui/sheet';
import { CheckAmount } from './check-amount';
import { ReceiptCamera, type Receipt } from './receipt-camera';

type Props = { onUse: (cents: number) => void; onClosed: () => void };

/** Takes a photo of a receipt and reads one amount from it. No photo is kept after this screen. */
export function ScanReceipt({ onUse, onClosed }: Props) {
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [nothing, setNothing] = useState(false);
  const closed = useRef(false);

  useEffect(() => {
    closed.current = false;
    return () => {
      closed.current = true;
      deletePhotos();
    };
  }, []);

  const read = (found: Receipt | null) => {
    if (closed.current) return deletePhotos(); // cancelled while the photo was being taken
    if (found?.amounts.length) return setReceipt(found);
    deletePhotos();
    setNothing(true);
  };
  const retake = () => {
    deletePhotos();
    setReceipt(null);
    setNothing(false);
  };

  return (
    <Modal
      statusBarTranslucent
      navigationBarTranslucent
      animationType="slide"
      onRequestClose={receipt ? retake : onClosed}
    >
      {receipt ? (
        <CheckAmount receipt={receipt} onRetake={retake} onUse={onUse} />
      ) : (
        <ReceiptCamera onCancel={onClosed} onRead={read} />
      )}
      {nothing && (
        <QuestionBox
          title="No amount found"
          note="Lay the receipt flat, in good light, with the total in the frame."
          yes="Try again"
          onYes={retake}
          no="Type the amount"
          onNo={onClosed}
          calm
        />
      )}
    </Modal>
  );
}
