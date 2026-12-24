import { useRouter } from 'expo-router';
import { useRef } from 'react';
import { FlatList, StyleSheet, useWindowDimensions, View } from 'react-native';
import { importWords, type Import } from '../../domain/csv';
import { formatPeso } from '../../domain/money';
import { useWallet } from '../../state/wallet';
import { Card, WideButton } from '../../ui/controls';
import { Fields } from '../../ui/fields';
import { confirm } from '../../ui/haptics';
import { Icon } from '../../ui/icon';
import { Sheet, type SheetHandle } from '../../ui/sheet';
import { Note, Txt } from '../../ui/text';
import { useColors } from '../../ui/theme';

type Props = { name: string; result: Import; onClosed: (chooseAnother: boolean) => void };

/** What an import will add, and which rows it cannot add. */
export function CsvSheet({ name, result, onClosed }: Props) {
  const router = useRouter();
  const colors = useColors();
  const { height } = useWindowDimensions();
  const { importEntries } = useWallet();
  const sheet = useRef<SheetHandle>(null);
  const chooseAnother = useRef(false);
  const { entries, bad } = result;
  const words = importWords(result);
  const total = (type: string) =>
    formatPeso(entries.reduce((sum, entry) => (entry.type === type ? sum + entry.cents : sum), 0));

  const add = () => {
    try {
      importEntries(entries);
    } catch {
      sheet.current?.ask({
        title: 'The import failed',
        note: 'Nothing was changed. Your data is as it was.',
        yes: 'Try again',
        onYes: add,
        no: 'Cancel',
        calm: true,
      });
      return;
    }
    confirm();
    sheet.current?.close();
    router.navigate('/');
  };

  return (
    <Sheet
      ref={sheet}
      title="Import CSV"
      action="Import"
      actionDisabled={!entries.length}
      onAction={add}
      pullContent={!bad.length} // or else the rows scroll
      onClosed={() => onClosed(chooseAnother.current)}
    >
      <Card>
        <Txt weight={600} numberOfLines={2}>
          {name}
        </Txt>
        <Txt size={15} line={20} color="label">
          {words.summary}
        </Txt>
      </Card>
      {entries.length > 0 && (
        <Fields>
          <Total name="Monthly budget" amount={total('budget')} />
          <Total name="Savings" amount={total('savings')} color="savings" />
          <Total name="Expenses" amount={total('expense')} color="expenses" />
        </Fields>
      )}
      {bad.length > 0 && (
        <>
          <View style={styles.problems}>
            <Icon name="error" size={20} color="red" />
            <Txt size={15} line={20} weight={600}>
              {words.problems}
            </Txt>
          </View>
          <FlatList
            data={bad}
            keyExtractor={({ row }) => String(row)}
            renderItem={({ item, index }) => (
              <View style={[styles.row, index > 0 && { borderTopWidth: 1, borderColor: colors.line }]}>
                <Txt>Row {item.row}</Txt>
                <Txt size={15} line={20} color="label" style={styles.reason}>
                  {item.reason}
                </Txt>
              </View>
            )}
            // 300 high, and less on a short phone. The rest of the sheet stays in place.
            style={[
              styles.rows,
              { backgroundColor: colors.card, maxHeight: Math.max(120, Math.min(300, height - (entries.length ? 500 : 400))) },
            ]}
            contentContainerStyle={styles.rowsContent}
          />
        </>
      )}
      {words.note !== '' && <Note>{words.note}</Note>}
      {!entries.length && (
        <View style={styles.another}>
          <WideButton
            title="Choose another file"
            onPress={() => {
              chooseAnother.current = true;
              sheet.current?.close();
            }}
          />
        </View>
      )}
    </Sheet>
  );
}

function Total({ name, amount, color = 'ink' }: { name: string; amount: string; color?: 'ink' | 'savings' | 'expenses' }) {
  return (
    <View accessible style={styles.total}>
      <Txt color={color}>{name}</Txt>
      <Txt color={color}>{amount}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  total: { height: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  problems: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 4, paddingHorizontal: 16 },
  rows: { flexGrow: 0, borderRadius: 20 },
  rowsContent: { paddingHorizontal: 16, paddingVertical: 5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11 },
  reason: { flex: 1, textAlign: 'right' },
  another: { marginTop: 4 },
});
