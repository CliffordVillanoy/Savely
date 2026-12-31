import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { formatInput, inputToCents, pressKey } from '../../domain/amount-input';
import { formatPeso } from '../../domain/money';
import { Amount } from '../../ui/amount';
import { Card } from '../../ui/controls';
import { NumberPad } from '../../ui/number-pad';
import { Note, Txt } from '../../ui/text';
import { Touch } from '../../ui/touch';
import { styles } from '../overview/report';
import { Line } from './payday-sheet';

export function Purchase({ left }: {left:number}) {
  const [value,set] = useState('');
  const cents = inputToCents(value);
  const remaining = left - cents;
  const short = remaining < 0;
  const valid = cents > 0 && !value.endsWith('.');
  return <>
    <ScrollView contentContainerStyle={styles.stack}>
      <Card>
        <Txt color="label">Purchase amount</Txt>
        <Amount text={formatInput(value)} size={32} line={46} />
        <View style={styles.line}>
          {[500,3500,12000].map(n => <Touch role="button" key={n} onPress={() => set(String(n))}
            style={{flex:1,minHeight:44,alignItems:'center',justifyContent:'center'}}>
            <Txt size={15} weight={600}>{formatPeso(n*100)}</Txt>
          </Touch>)}
        </View>
      </Card>
      {valid ?
        <Card>
          <Txt weight={600}>{short ? 'Shortfall' : 'Left after purchase'}</Txt>
          <Amount text={formatPeso(Math.abs(remaining),true)} size={28} line={38} color={short ? 'red' : 'ink'} />
        </Card>
      : <Txt color="label">Enter a purchase amount greater than zero.</Txt>}
      <Note>Try any amount. Your balance stays the same.</Note>
      {valid && <Card>
          <Line title="After scheduled dues" value={formatPeso(left,true)} />
          <Line title="Purchase" value={formatPeso(-cents,true)} />
      </Card>}
    </ScrollView>
    <NumberPad compact onKey={key => set(previous => pressKey(previous,key))} />
  </>;
}
