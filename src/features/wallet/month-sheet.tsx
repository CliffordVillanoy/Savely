import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { FIRST_YEAR, LAST_YEAR, MONTH_NAMES, monthOf, today, toMonth } from '../../domain/date';
import { useWallet } from '../../state/wallet';
import { Sheet, type SheetHandle } from '../../ui/sheet';
import { Txt } from '../../ui/text';
import { useColors } from '../../ui/theme';
import { Touch } from '../../ui/touch';
import { Wheel, WHEEL_HEIGHT, type WheelHandle } from '../../ui/wheel';

// shortcut: the months repeat for 50 turns each way, not forever. Nobody scrolls further in one go.
const TURNS = 100;
const MONTHS = Array.from({ length: 12 * TURNS }, (_, i) => MONTH_NAMES[i % 12]);
const YEARS = Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, i) => String(FIRST_YEAR + i));

export function MonthSheet({ onClosed, yearly }: { yearly?: boolean; onClosed: () => void }) {
  const { month, setMonth } = useWallet();
  const sheet = useRef<SheetHandle>(null);
  const months = useRef<WheelHandle>(null);
  const years = useRef<WheelHandle>(null);
  const [year, number] = month.split('-').map(Number);

  const turnToThisMonth = () => {
    const [thisYear, thisNumber] = monthOf(today()).split('-').map(Number);
    years.current!.turnTo(thisYear - FIRST_YEAR);
    if (yearly) return;
    const from = months.current!.index();
    const steps = ((((thisNumber - 1 - from) % 12) + 18) % 12) - 6; // the short way round
    months.current!.turnTo(from + steps);
  };

  return (
    <Sheet
      ref={sheet}
      title={yearly ? "Year" : "Month"}
      action="Done"
      pullContent={false}
      onAction={() => {
        setMonth(toMonth(FIRST_YEAR + years.current!.index(), yearly ? number - 1 : months.current!.index() % 12));
        sheet.current?.close();
      }}
      onClosed={onClosed}
    >
      <View style={styles.wheels}>
        <View style={[styles.band, { backgroundColor: useColors().wheelBand }]} />
        {!yearly && <Wheel ref={months} label="Month" rows={MONTHS} start={(12 * TURNS) / 2 + number - 1} flex={1.3} />}
        <Wheel ref={years} label="Year" rows={YEARS} start={year - FIRST_YEAR} />
      </View>
      <Touch role="button" onPress={turnToThisMonth} style={styles.now}>
        <Txt weight={500}>{yearly ? 'This year' : 'This month'}</Txt>
      </Touch>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  wheels: { flexDirection: 'row', height: WHEEL_HEIGHT },
  band: { position: 'absolute', left: 0, right: 0, top: 90, height: 36, borderRadius: 10 },
  now: { height: 44, paddingHorizontal: 16, alignSelf: 'center', justifyContent: 'center' },
});
